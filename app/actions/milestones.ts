"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

export async function createMilestoneAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) throw new Error("Style not found");
  const due = String(formData.get("dueDate") || "");
  if (!due) return;
  const m = await prisma.milestone.create({
    data: {
      styleId,
      name: String(formData.get("name")).trim(),
      dueDate: new Date(due),
      status: "PENDING",
    },
    include: { style: true },
  });
  await logActivity(styleId, user.id, "MILESTONE_ADDED", `Milestone added: ${m.name} (${m.style.styleNumber})`);
  revalidatePath("/calendar");
  revalidatePath(`/styles/${styleId}`);
}

export async function updateMilestoneStatusAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.milestone.findUnique({ where: { id }, include: { style: true } });
  if (!existing || existing.style.orgId !== user.orgId) throw new Error("Milestone not found");
  const status = String(formData.get("status"));
  const m = await prisma.milestone.update({
    where: { id },
    data: { status, completedAt: status === "DONE" ? new Date() : null },
    include: { style: true },
  });
  await logActivity(m.styleId, user.id, "MILESTONE_UPDATED", `Milestone "${m.name}" (${m.style.styleNumber}) → ${status}`);
  revalidatePath("/calendar");
  revalidatePath(`/styles/${m.styleId}`);
}

export async function deleteMilestoneAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const m = await prisma.milestone.findUnique({ where: { id }, include: { style: true } });
  if (!m || m.style.orgId !== user.orgId) return;
  await prisma.milestone.delete({ where: { id } });
  revalidatePath("/calendar");
  revalidatePath(`/styles/${m.styleId}`);
}
