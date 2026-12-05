"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity, scenarioLanded, bomTotal } from "@/lib/activity";
import { notifyRoles } from "@/lib/notify";

function num(v: FormDataEntryValue | null, fallback = 0): number {
  const n = parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : fallback;
}
function parseDate(v: FormDataEntryValue | null): Date | null {
  const s = String(v || "").trim();
  return s ? new Date(s) : null;
}

export async function createScenarioAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const style = await prisma.style.findFirst({
    where: { id: styleId, orgId: user.orgId },
    include: { bomLines: true },
  });
  if (!style) throw new Error("Style not found");
  const useBom = String(formData.get("useBom") || "") === "1";
  const scenario = await prisma.costScenario.create({
    data: {
      styleId,
      name: String(formData.get("name") || "Scenario").trim(),
      supplierId: Number(formData.get("supplierId")) || null,
      materialCost: useBom ? bomTotal(style.bomLines) : num(formData.get("materialCost")),
      laborCost: num(formData.get("laborCost"), style.laborCost),
      overheadCost: num(formData.get("overheadCost"), style.overheadCost),
      freightCost: num(formData.get("freightCost")),
      dutyPct: num(formData.get("dutyPct")),
      marginPct: num(formData.get("marginPct"), 50),
      notes: String(formData.get("notes") || "").trim(),
    },
  });
  await logActivity(styleId, user.id, "COSTING_UPDATED",
    `Cost scenario "${scenario.name}" created — landed ${scenarioLanded(scenario).toFixed(2)}`);
  revalidatePath(`/styles/${styleId}`);
}

export async function deleteScenarioAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const sc = await prisma.costScenario.findUnique({ where: { id }, include: { style: true } });
  if (!sc || sc.style.orgId !== user.orgId) return;
  await prisma.costScenario.delete({ where: { id } });
  await logActivity(sc.styleId, user.id, "COSTING_UPDATED", `Cost scenario "${sc.name}" deleted`);
  revalidatePath(`/styles/${sc.styleId}`);
}

export async function createRfqAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) throw new Error("Style not found");
  const count = await prisma.rfq.count({ where: { orgId: user.orgId } });
  const rfq = await prisma.rfq.create({
    data: {
      orgId: user.orgId,
      code: `RFQ-${String(count + 1).padStart(4, "0")}`,
      styleId,
      title: String(formData.get("title") || "Costing RFQ").trim(),
      dueDate: parseDate(formData.get("dueDate")),
      notes: String(formData.get("notes") || "").trim(),
      status: "OPEN",
    },
  });
  await logActivity(styleId, user.id, "RFQ_CREATED", `${rfq.code} opened: ${rfq.title}`);
  revalidatePath(`/styles/${styleId}`);
  revalidatePath("/rfqs");
  if (String(formData.get("fromPage") || "") === "rfqs") redirect(`/rfqs/${rfq.id}`);
}

export async function addQuoteAction(formData: FormData) {
  const user = await requireUser();
  const rfqId = Number(formData.get("rfqId"));
  const supplierId = Number(formData.get("supplierId"));
  // supplier-role users may only quote as their own supplier
  if (user.role === "SUPPLIER" && user.supplierId !== supplierId) {
    throw new Error("Suppliers can only submit quotes for their own company");
  }
  const rfq = await prisma.rfq.findFirst({ where: { id: rfqId, orgId: user.orgId } });
  if (!rfq) throw new Error("RFQ not found");
  const alreadyQuoted = await prisma.rfqQuote.findUnique({
    where: { rfqId_supplierId: { rfqId, supplierId } },
  });
  const quote = await prisma.rfqQuote.upsert({
    where: { rfqId_supplierId: { rfqId, supplierId } },
    create: {
      rfqId, supplierId,
      unitPrice: num(formData.get("unitPrice")),
      moq: Math.round(num(formData.get("moq"))),
      leadTimeDays: Math.round(num(formData.get("leadTimeDays"))),
      notes: String(formData.get("notes") || "").trim(),
      status: "SUBMITTED",
    },
    update: {
      unitPrice: num(formData.get("unitPrice")),
      moq: Math.round(num(formData.get("moq"))),
      leadTimeDays: Math.round(num(formData.get("leadTimeDays"))),
      notes: String(formData.get("notes") || "").trim(),
      status: "SUBMITTED",
    },
  });
  if (rfq.status === "OPEN") {
    await prisma.rfq.update({ where: { id: rfqId }, data: { status: "QUOTES_RECEIVED" } });
  }
  if (rfq) {
    await logActivity(rfq.styleId, user.id, "RFQ_QUOTE", `Quote received on ${rfq.code}: ${quote.unitPrice}/pc`);
    if (!alreadyQuoted) {
      const supplier = await prisma.supplier.findFirst({ where: { id: supplierId, orgId: user.orgId } });
      await notifyRoles(
        ["ADMIN", "MERCHANDISER"],
        {
          type: "RFQ_QUOTE",
          title: `New quote on ${rfq.code}`,
          body: `${supplier?.name ?? "A supplier"} quoted ${quote.unitPrice}/pc (MOQ ${quote.moq}, lead ${quote.leadTimeDays}d) — ${rfq.title}`,
          link: `/rfqs/${rfqId}`,
        },
        user.id,
        user.orgId
      );
    }
  }
  revalidatePath(`/rfqs/${rfqId}`);
  revalidatePath("/rfqs");
  revalidatePath("/portal");
  if (rfq) revalidatePath(`/styles/${rfq.styleId}`);
}

export async function awardQuoteAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const quoteId = Number(formData.get("quoteId"));
  const quote = await prisma.rfqQuote.findUnique({ where: { id: quoteId }, include: { rfq: true, supplier: true } });
  if (!quote || quote.rfq.orgId !== user.orgId) return;
  await prisma.rfqQuote.updateMany({ where: { rfqId: quote.rfqId }, data: { status: "REJECTED" } });
  await prisma.rfqQuote.update({ where: { id: quoteId }, data: { status: "AWARDED" } });
  await prisma.rfq.update({ where: { id: quote.rfqId }, data: { status: "AWARDED" } });
  await logActivity(quote.rfq.styleId, user.id, "RFQ_AWARDED",
    `${quote.rfq.code} awarded to ${quote.supplier.name} at ${quote.unitPrice}/pc`);
  revalidatePath(`/rfqs/${quote.rfqId}`);
  revalidatePath("/rfqs");
  revalidatePath(`/styles/${quote.rfq.styleId}`);
}

export async function updateRfqStatusAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  const existing = await prisma.rfq.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("RFQ not found");
  const rfq = await prisma.rfq.update({ where: { id }, data: { status } });
  revalidatePath(`/rfqs/${id}`);
  revalidatePath("/rfqs");
  revalidatePath(`/styles/${rfq.styleId}`);
}
