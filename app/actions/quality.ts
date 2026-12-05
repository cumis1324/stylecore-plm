"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

function parseDate(v: FormDataEntryValue | null): Date | null {
  const s = String(v || "").trim();
  return s ? new Date(s) : null;
}

export async function createQualityItemAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "QUALITY", "EDIT");
  const styleId = Number(formData.get("styleId")) || null;
  const item = await prisma.qualityItem.create({
    data: {
      orgId: user.orgId,
      type: String(formData.get("type") || "LAB_DIP"),
      title: String(formData.get("title") || "Quality item").trim(),
      styleId,
      supplierId: Number(formData.get("supplierId")) || null,
      status: String(formData.get("status") || "PENDING"),
      result: String(formData.get("result") || "PENDING"),
      dueDate: parseDate(formData.get("dueDate")),
      comments: String(formData.get("comments") || "").trim(),
    },
  });
  if (styleId) await logActivity(styleId, user.id, "QUALITY_CREATED", `${item.type}: ${item.title}`);
  revalidatePath("/quality");
  if (styleId) revalidatePath(`/styles/${styleId}`);
}

export async function updateQualityItemAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "QUALITY", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.qualityItem.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Quality item not found");
  const item = await prisma.qualityItem.update({
    where: { id },
    data: {
      status: String(formData.get("status")),
      result: String(formData.get("result")),
      comments: String(formData.get("comments") || "").trim(),
      dueDate: parseDate(formData.get("dueDate")),
    },
  });
  if (item.styleId) {
    await logActivity(item.styleId, user.id, "QUALITY_UPDATED", `${item.type} "${item.title}" → ${item.status} (${item.result})`);
    revalidatePath(`/styles/${item.styleId}`);
  }
  revalidatePath("/quality");
}

export async function deleteQualityItemAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "QUALITY", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.qualityItem.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Quality item not found");
  await prisma.qualityItem.delete({ where: { id } });
  revalidatePath("/quality");
}
