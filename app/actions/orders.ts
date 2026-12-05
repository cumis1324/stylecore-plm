"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import { fireWebhook } from "@/lib/webhooks";

function num(v: FormDataEntryValue | null, fallback = 0): number {
  const n = parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : fallback;
}
function parseDate(v: FormDataEntryValue | null): Date | null {
  const s = String(v || "").trim();
  return s ? new Date(s) : null;
}

import { breakdownTotal } from "@/lib/po";

export async function createPoAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "ORDERS", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) throw new Error("Style not found");
  const breakdown = String(formData.get("sizeBreakdown") || "").trim();
  const fromBreakdown = breakdownTotal(breakdown);
  const count = await prisma.purchaseOrder.count({ where: { orgId: user.orgId } });
  const po = await prisma.purchaseOrder.create({
    data: {
      orgId: user.orgId,
      poNumber: String(formData.get("poNumber") || "").trim() || `PO-${2600 + count + 1}`,
      styleId,
      supplierId: Number(formData.get("supplierId")),
      quantity: fromBreakdown > 0 ? fromBreakdown : Math.round(num(formData.get("quantity"))),
      sizeBreakdown: breakdown,
      unitPrice: num(formData.get("unitPrice")),
      exFactoryDate: parseDate(formData.get("exFactoryDate")),
      shipDate: parseDate(formData.get("shipDate")),
      incoterm: String(formData.get("incoterm") || "FOB"),
      paymentTerms: String(formData.get("paymentTerms") || "").trim(),
      status: String(formData.get("status") || "ISSUED"),
      notes: String(formData.get("notes") || "").trim(),
    },
  });
  await logActivity(styleId, user.id, "PO_CREATED", `${po.poNumber} issued — ${po.quantity} units`);
  await fireWebhook(user.orgId, "po.created", {
    id: po.id, poNumber: po.poNumber, styleId: po.styleId, supplierId: po.supplierId,
    quantity: po.quantity, unitPrice: po.unitPrice, status: po.status,
  });
  revalidatePath("/orders");
  revalidatePath("/line-plan");
  revalidatePath("/portal");
  redirect("/orders");
}

export async function updatePoStatusAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "ORDERS", "EDIT");
  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  const existing = await prisma.purchaseOrder.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Purchase order not found");
  const po = await prisma.purchaseOrder.update({ where: { id }, data: { status } });
  await logActivity(po.styleId, user.id, "PO_UPDATED", `${po.poNumber} status → ${status}`);
  revalidatePath("/orders");
  revalidatePath("/portal");
}

/** V7: edit trade terms (incoterm + payment terms) used by commercial documents. */
export async function updatePoTradeTermsAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "ORDERS", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.purchaseOrder.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Purchase order not found");
  const incoterm = String(formData.get("incoterm") || "FOB");
  const paymentTerms = String(formData.get("paymentTerms") || "").trim();
  const po = await prisma.purchaseOrder.update({ where: { id }, data: { incoterm, paymentTerms } });
  await logActivity(po.styleId, user.id, "PO_UPDATED", `${po.poNumber} trade terms → ${incoterm}${paymentTerms ? `, ${paymentTerms}` : ""}`);
  revalidatePath("/orders");
}

export async function addWipUpdateAction(formData: FormData) {
  const user = await requireUser();
  const poId = Number(formData.get("poId"));
  // supplier-role users may only post WIP on their own POs
  const po = await prisma.purchaseOrder.findFirst({ where: { id: poId, orgId: user.orgId } });
  if (!po) return;
  if (user.role === "SUPPLIER" && user.supplierId !== po.supplierId) {
    throw new Error("Suppliers can only update their own purchase orders");
  }
  const pct = Math.min(100, Math.max(0, Math.round(num(formData.get("pctComplete")))));
  await prisma.wipUpdate.create({
    data: {
      poId,
      stage: String(formData.get("stage") || "Sewing"),
      pctComplete: pct,
      note: String(formData.get("note") || "").trim(),
    },
  });
  if (pct > 0 && po.status === "ISSUED") {
    await prisma.purchaseOrder.update({ where: { id: poId }, data: { status: "IN_PRODUCTION" } });
  }
  await logActivity(po.styleId, user.id, "WIP_UPDATED", `${po.poNumber}: ${String(formData.get("stage"))} at ${pct}%`);
  revalidatePath("/orders");
  revalidatePath("/portal");
}

export async function deletePoAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "ORDERS", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.purchaseOrder.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Purchase order not found");
  await prisma.purchaseOrder.delete({ where: { id } });
  revalidatePath("/orders");
  revalidatePath("/line-plan");
}
