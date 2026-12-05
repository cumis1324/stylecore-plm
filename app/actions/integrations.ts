"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { getErpConfig, pushErpPurchaseOrders, pushErpStyles, testErpConnection } from "@/lib/erp";

const BASE = "/settings/integrations";

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN: admin only");
  return user;
}

/** Create or update the org's generic ERP connector configuration. */
export async function saveErpConfigAction(formData: FormData) {
  const admin = await requireAdmin();
  const name = String(formData.get("name") || "Primary ERP").trim() || "Primary ERP";
  const baseUrl = String(formData.get("baseUrl") || "").trim();
  const apiKeyInput = String(formData.get("apiKey") || "").trim();
  const enabled = formData.get("enabled") === "on";
  const existing = await getErpConfig(admin.orgId);
  // Blank key field keeps the stored key (the form never shows it in full).
  const apiKey = apiKeyInput || existing?.apiKey || "";
  if (existing) {
    await prisma.erpIntegration.update({ where: { id: existing.id }, data: { name, baseUrl, apiKey, enabled } });
  } else {
    await prisma.erpIntegration.create({ data: { orgId: admin.orgId, name, baseUrl, apiKey, enabled } });
  }
  await logActivity(null, admin.id, "ERP_CONFIG_SAVED", `${name} → ${baseUrl || "(no URL)"} (${enabled ? "enabled" : "disabled"})`, { orgId: admin.orgId });
  revalidatePath(BASE);
}

export async function testErpConnectionAction() {
  const admin = await requireAdmin();
  await testErpConnection(admin.orgId);
  revalidatePath(BASE);
}

export async function pushErpStylesAction() {
  const admin = await requireAdmin();
  const r = await pushErpStyles(admin.orgId);
  await logActivity(null, admin.id, "ERP_PUSH_STYLES", `${r.count} styles — ${r.status}`, { orgId: admin.orgId });
  revalidatePath(BASE);
}

export async function pushErpPosAction() {
  const admin = await requireAdmin();
  const r = await pushErpPurchaseOrders(admin.orgId);
  await logActivity(null, admin.id, "ERP_PUSH_POS", `${r.count} purchase orders — ${r.status}`, { orgId: admin.orgId });
  revalidatePath(BASE);
}
