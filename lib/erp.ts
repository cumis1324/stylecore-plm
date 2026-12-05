import { prisma } from "./prisma";
import { signWebhookPayload } from "./webhooks";

/**
 * Generic ERP connector (V7). One outbound endpoint per organization:
 * StyleCore POSTs signed JSON payloads (entity pushes and connection tests)
 * to the configured base URL. Deliveries reuse the webhook HMAC signing
 * scheme, with the integration API key as the signing key, and every
 * attempt is recorded in SyncLog.
 *
 * This is a generic JSON connector — it is NOT a certified SAP / Oracle /
 * Dynamics integration.
 */

export function maskApiKey(key: string): string {
  if (!key) return "";
  if (key.length <= 4) return "••••";
  return `••••••••${key.slice(-4)}`;
}

export async function getErpConfig(orgId: number) {
  return prisma.erpIntegration.findFirst({ where: { orgId }, orderBy: { id: "asc" } });
}

interface DeliverResult {
  status: "SUCCESS" | "FAILED";
  responseCode: number | null;
  message: string;
}

async function deliver(
  orgId: number,
  config: { baseUrl: string; apiKey: string },
  event: string,
  entity: string,
  entityRef: string,
  action: string,
  payload: Record<string, unknown>,
): Promise<DeliverResult> {
  const body = JSON.stringify({ event, orgId, sentAt: new Date().toISOString(), data: payload });
  let result: DeliverResult = { status: "FAILED", responseCode: null, message: "" };
  try {
    const res = await fetch(config.baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": config.apiKey,
        "X-StyleCore-Event": event,
        "X-StyleCore-Signature": signWebhookPayload(config.apiKey, body),
      },
      body,
      signal: AbortSignal.timeout(8000),
    });
    result = {
      status: res.ok ? "SUCCESS" : "FAILED",
      responseCode: res.status,
      message: res.ok ? "Endpoint accepted the payload" : `Endpoint responded with HTTP ${res.status}`,
    };
  } catch (e) {
    result = { status: "FAILED", responseCode: null, message: e instanceof Error ? e.message : String(e) };
  }
  await prisma.syncLog.create({
    data: { orgId, entity, entityRef, action, status: result.status, responseCode: result.responseCode, message: result.message },
  }).catch(() => {});
  return result;
}

/** POST a small signed ping payload to the configured endpoint. */
export async function testErpConnection(orgId: number): Promise<DeliverResult & { configured: boolean }> {
  const config = await getErpConfig(orgId);
  if (!config) return { configured: false, status: "FAILED", responseCode: null, message: "No ERP endpoint configured" };
  const r = await deliver(orgId, config, "erp.test", "CONNECTION", "", "TEST", { ping: true, source: "StyleCore PLM" });
  return { configured: true, ...r };
}

/** Push all of the org's styles as one signed JSON payload. */
export async function pushErpStyles(orgId: number): Promise<DeliverResult & { count: number }> {
  const config = await getErpConfig(orgId);
  if (!config) return { count: 0, status: "FAILED", responseCode: null, message: "No ERP endpoint configured" };
  if (!config.enabled) return { count: 0, status: "FAILED", responseCode: null, message: "Integration is disabled" };
  const styles = await prisma.style.findMany({
    where: { orgId },
    select: {
      id: true, styleNumber: true, name: true, brand: true, season: true,
      category: true, status: true, targetPrice: true, laborCost: true, overheadCost: true,
    },
    orderBy: { styleNumber: "asc" },
  });
  const r = await deliver(orgId, config, "erp.push", "STYLE", "", "PUSH", { styles });
  return { count: styles.length, ...r, message: `${r.message} — ${styles.length} style(s)` };
}

/** Push all of the org's purchase orders as one signed JSON payload. */
export async function pushErpPurchaseOrders(orgId: number): Promise<DeliverResult & { count: number }> {
  const config = await getErpConfig(orgId);
  if (!config) return { count: 0, status: "FAILED", responseCode: null, message: "No ERP endpoint configured" };
  if (!config.enabled) return { count: 0, status: "FAILED", responseCode: null, message: "Integration is disabled" };
  const pos = await prisma.purchaseOrder.findMany({
    where: { orgId },
    include: { style: { select: { styleNumber: true, name: true } }, supplier: { select: { name: true, country: true } } },
    orderBy: { poNumber: "asc" },
  });
  const data = pos.map((po) => ({
    id: po.id,
    poNumber: po.poNumber,
    styleNumber: po.style.styleNumber,
    styleName: po.style.name,
    supplier: po.supplier.name,
    supplierCountry: po.supplier.country,
    quantity: po.quantity,
    sizeBreakdown: po.sizeBreakdown,
    unitPrice: po.unitPrice,
    totalValue: Math.round(po.quantity * po.unitPrice * 100) / 100,
    status: po.status,
    incoterm: po.incoterm,
    paymentTerms: po.paymentTerms,
    exFactoryDate: po.exFactoryDate?.toISOString() ?? null,
    shipDate: po.shipDate?.toISOString() ?? null,
  }));
  const r = await deliver(orgId, config, "erp.push", "PURCHASE_ORDER", "", "PUSH", { purchaseOrders: data });
  return { count: data.length, ...r, message: `${r.message} — ${data.length} purchase order(s)` };
}
