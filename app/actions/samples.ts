"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { notifyRoles } from "@/lib/notify";

export async function createSampleAction(formData: FormData) {
  const user = await requireUser();
  const styleId = Number(formData.get("styleId"));
  const supplierId = String(formData.get("supplierId") || "");
  const due = String(formData.get("dueDate") || "");
  const sample = await prisma.sample.create({
    data: {
      styleId,
      type: String(formData.get("type")),
      status: "REQUESTED",
      supplierId: supplierId ? Number(supplierId) : null,
      size: String(formData.get("size") || "M"),
      quantity: parseInt(String(formData.get("quantity") || "1"), 10) || 1,
      dueDate: due ? new Date(due) : null,
      fittingComments: String(formData.get("fittingComments") || "").trim(),
    },
    include: { style: true },
  });
  await logActivity(styleId, user.id, "SAMPLE_CREATED", `${sample.type} sample requested for ${sample.style.styleNumber}`);
  revalidatePath("/samples");
  revalidatePath(`/styles/${styleId}`);
  redirect("/samples");
}

export async function updateSampleAction(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const existing = await prisma.sample.findUnique({ where: { id } });
  if (!existing) throw new Error("Sample not found");
  const newStatus = String(formData.get("status"));
  const due = String(formData.get("dueDate") || "");
  const supplierId = String(formData.get("supplierId") || "");
  await prisma.sample.update({
    where: { id },
    data: {
      type: String(formData.get("type")),
      status: newStatus,
      supplierId: supplierId ? Number(supplierId) : null,
      size: String(formData.get("size") || "M"),
      quantity: parseInt(String(formData.get("quantity") || "1"), 10) || 1,
      dueDate: due ? new Date(due) : null,
      fittingComments: String(formData.get("fittingComments") || "").trim(),
    },
  });
  if (existing.status !== newStatus) {
    await logActivity(existing.styleId, user.id, "SAMPLE_UPDATED", `${existing.type} sample status ${existing.status} → ${newStatus}`);
    const style = await prisma.style.findUnique({ where: { id: existing.styleId } });
    await notifyRoles(
      ["ADMIN", "MERCHANDISER"],
      {
        type: "SAMPLE_STATUS",
        title: `Sample ${existing.type} → ${newStatus}`,
        body: style ? `${style.styleNumber} — ${style.name}` : `Style #${existing.styleId}`,
        link: "/samples",
      },
      user.id
    );
  }
  revalidatePath("/samples");
  revalidatePath(`/styles/${existing.styleId}`);
}

export async function deleteSampleAction(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id"));
  await prisma.sample.delete({ where: { id } });
  revalidatePath("/samples");
  redirect("/samples");
}
