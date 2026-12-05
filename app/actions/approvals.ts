"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function createApprovalAction(formData: FormData) {
  const user = await requireUser();
  const styleId = Number(formData.get("styleId")) || null;
  const approval = await prisma.approval.create({
    data: {
      entityType: String(formData.get("entityType") || "STYLE"),
      entityId: Number(formData.get("entityId") || styleId || 0),
      entityLabel: String(formData.get("entityLabel") || "").trim(),
      styleId,
      title: String(formData.get("title") || "Approval request").trim(),
      steps: String(formData.get("steps") || "").trim(),
      approverRole: String(formData.get("approverRole") || "ADMIN"),
      requestedById: user.id,
      status: "PENDING",
    },
  });
  if (styleId) {
    await logActivity(styleId, user.id, "APPROVAL_REQUESTED", `${approval.title} (${approval.entityType})`);
    revalidatePath(`/styles/${styleId}`);
    revalidatePath(`/styles/${styleId}/techpack`);
  }
}

export async function decideApprovalAction(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const decision = String(formData.get("decision")); // APPROVED | REJECTED
  const comment = String(formData.get("comment") || "").trim();
  const approval = await prisma.approval.update({
    where: { id },
    data: {
      status: decision === "APPROVED" ? "APPROVED" : "REJECTED",
      comment,
      decidedById: user.id,
      decidedAt: new Date(),
    },
  });
  if (approval.styleId) {
    await logActivity(approval.styleId, user.id, "APPROVAL_DECIDED",
      `${approval.title} → ${approval.status}${comment ? `: ${comment}` : ""}`);
    revalidatePath(`/styles/${approval.styleId}`);
    revalidatePath(`/styles/${approval.styleId}/techpack`);
  }
}
