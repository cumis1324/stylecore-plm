"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

function data(formData: FormData) {
  const supplierId = String(formData.get("supplierId") || "");
  return {
    code: String(formData.get("code")).trim(),
    name: String(formData.get("name")).trim(),
    type: String(formData.get("type")),
    composition: String(formData.get("composition") || "").trim(),
    color: String(formData.get("color") || "").trim(),
    unit: String(formData.get("unit") || "m"),
    unitPrice: parseFloat(String(formData.get("unitPrice") || "0")) || 0,
    sustainabilityScore: Math.min(100, Math.max(0, parseFloat(String(formData.get("sustainabilityScore") || "0")) || 0)),
    certifications: String(formData.get("certifications") || "").trim(),
    carbonFactor: parseFloat(String(formData.get("carbonFactor") || "0")) || 0,
    supplierId: supplierId ? Number(supplierId) : null,
  };
}

export async function createMaterialAction(formData: FormData) {
  await requireUser();
  await prisma.material.create({ data: data(formData) });
  revalidatePath("/materials");
  redirect("/materials");
}

export async function updateMaterialAction(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id"));
  await prisma.material.update({ where: { id }, data: data(formData) });
  revalidatePath("/materials");
  redirect("/materials");
}

export async function deleteMaterialAction(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id"));
  const used = await prisma.bomLine.count({ where: { materialId: id } });
  if (used > 0) {
    redirect(`/materials?error=Material+is+used+in+${used}+BOM+line(s)+and+cannot+be+deleted`);
  }
  await prisma.material.delete({ where: { id } });
  revalidatePath("/materials");
  redirect("/materials");
}
