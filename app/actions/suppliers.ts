"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";

function data(formData: FormData) {
  return {
    name: String(formData.get("name")).trim(),
    country: String(formData.get("country")).trim(),
    contactName: String(formData.get("contactName") || "").trim(),
    contactEmail: String(formData.get("contactEmail") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    rating: Math.min(5, Math.max(0, parseFloat(String(formData.get("rating") || "3")) || 3)),
    notes: String(formData.get("notes") || "").trim(),
  };
}

export async function createSupplierAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "SUPPLIERS", "EDIT");
  await prisma.supplier.create({ data: { ...data(formData), orgId: user.orgId } });
  revalidatePath("/suppliers");
  redirect("/suppliers");
}

export async function updateSupplierAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "SUPPLIERS", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.supplier.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Supplier not found");
  await prisma.supplier.update({ where: { id }, data: data(formData) });
  revalidatePath("/suppliers");
  redirect("/suppliers");
}

export async function deleteSupplierAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "SUPPLIERS", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.supplier.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Supplier not found");
  await prisma.supplier.delete({ where: { id } });
  revalidatePath("/suppliers");
  redirect("/suppliers");
}
