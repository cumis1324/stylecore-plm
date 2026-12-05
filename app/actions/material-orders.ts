"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";

function parseDate(v: FormDataEntryValue | null): Date | null {
  const s = String(v || "").trim();
  return s ? new Date(s) : null;
}
function num(v: FormDataEntryValue | null, fallback = 0): number {
  const n = parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : fallback;
}

function statusFor(quantity: number, receivedQty: number, current: string): string {
  if (current === "CANCELLED") return current;
  if (receivedQty >= quantity && quantity > 0) return "RECEIVED";
  if (receivedQty > 0) return "PARTIALLY_RECEIVED";
  return current === "DRAFT" ? "DRAFT" : "ORDERED";
}

export async function createMaterialOrderAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "ORDERS", "EDIT");
  const materialId = Number(formData.get("materialId"));
  const material = await prisma.material.findFirst({ where: { id: materialId, orgId: user.orgId } });
  if (!material) throw new Error("Material not found");
  const count = await prisma.materialOrder.count({ where: { orgId: user.orgId } });
  const quantity = num(formData.get("quantity"));
  const receivedQty = Math.min(num(formData.get("receivedQty")), quantity);
  const statusRaw = String(formData.get("status") || "ORDERED");
  await prisma.materialOrder.create({
    data: {
      orgId: user.orgId,
      poNumber: `MPO-${String(count + 1).padStart(4, "0")}`,
      materialId,
      supplierId: Number(formData.get("supplierId")) || material.supplierId || 0,
      quantity,
      receivedQty,
      unit: material.unit,
      unitPrice: num(formData.get("unitPrice"), material.unitPrice),
      orderDate: parseDate(formData.get("orderDate")) ?? new Date(),
      expectedDate: parseDate(formData.get("expectedDate")),
      status: statusFor(quantity, receivedQty, statusRaw),
      notes: String(formData.get("notes") || "").trim(),
    },
  });
  revalidatePath("/material-orders");
}

export async function receiveMaterialOrderAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "ORDERS", "EDIT");
  const id = Number(formData.get("id"));
  const add = num(formData.get("receiveQty"));
  const order = await prisma.materialOrder.findFirst({ where: { id, orgId: user.orgId } });
  if (!order || add <= 0) return;
  const receivedQty = Math.min(order.quantity, order.receivedQty + add);
  await prisma.materialOrder.update({
    where: { id },
    data: { receivedQty, status: statusFor(order.quantity, receivedQty, order.status) },
  });
  revalidatePath("/material-orders");
}

export async function updateMaterialOrderStatusAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "ORDERS", "EDIT");
  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  const order = await prisma.materialOrder.findFirst({ where: { id, orgId: user.orgId } });
  if (!order) return;
  await prisma.materialOrder.update({
    where: { id },
    data: {
      status,
      receivedQty: status === "RECEIVED" ? order.quantity : order.receivedQty,
    },
  });
  revalidatePath("/material-orders");
}

export async function deleteMaterialOrderAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "ORDERS", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.materialOrder.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) return;
  await prisma.materialOrder.delete({ where: { id } });
  revalidatePath("/material-orders");
}
