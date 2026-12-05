"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import { notifyRoles } from "@/lib/notify";
import { parseStepsJson, type ApprovalStep } from "@/lib/approvals";

async function templateSteps(entityType: string, orgId: number): Promise<ApprovalStep[]> {
  const tpl = await prisma.workflowTemplate.findFirst({ where: { orgId, entityType } });
  if (!tpl) return [];
  try {
    const steps = JSON.parse(tpl.steps) as { name: string; approverRole: string }[];
    if (!Array.isArray(steps)) return [];
    return steps.map((s) => ({ name: s.name, approverRole: s.approverRole, status: "PENDING" }));
  } catch {
    return [];
  }
}

export async function createApprovalAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId")) || null;
  const entityType = String(formData.get("entityType") || "STYLE");

  // Workflow templates drive the ordered approval steps when one exists.
  const steps = await templateSteps(entityType, user.orgId);
  const approverRole = steps.length
    ? steps[0].approverRole
    : String(formData.get("approverRole") || "ADMIN");
  const stepsText = steps.length
    ? steps.map((s) => s.name).join(" → ")
    : String(formData.get("steps") || "").trim();

  const approval = await prisma.approval.create({
    data: {
      orgId: user.orgId,
      entityType,
      entityId: Number(formData.get("entityId") || styleId || 0),
      entityLabel: String(formData.get("entityLabel") || "").trim(),
      styleId,
      title: String(formData.get("title") || "Approval request").trim(),
      steps: stepsText,
      approverRole,
      currentStep: 0,
      stepsJson: JSON.stringify(steps),
      requestedById: user.id,
      status: "PENDING",
    },
  });

  await notifyRoles(
    [approval.approverRole],
    {
      type: "APPROVAL_REQUESTED",
      title: `Approval requested: ${approval.title}`,
      body: `${approval.entityType}${approval.entityLabel ? ` — ${approval.entityLabel}` : ""}${steps.length ? ` · step 1 of ${steps.length}: ${steps[0].name}` : ""}`,
      link: styleId ? `/styles/${styleId}` : "/inbox",
    },
    user.id,
    user.orgId
  );

  if (styleId) {
    await logActivity(styleId, user.id, "APPROVAL_REQUESTED", `${approval.title} (${approval.entityType})`);
    revalidatePath(`/styles/${styleId}`);
    revalidatePath(`/styles/${styleId}/techpack`);
  }
}

export async function decideApprovalAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const decision = String(formData.get("decision")); // APPROVED | REJECTED
  const comment = String(formData.get("comment") || "").trim();
  const existing = await prisma.approval.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing || existing.status !== "PENDING") return;

  const steps = parseStepsJson(existing.stepsJson);

  // Template-driven approval: only the current step is actionable, and only
  // by a user with the step's approver role (Admin can always act).
  if (steps.length > 0) {
    const current = steps[existing.currentStep];
    if (!current) return;
    if (user.role !== "ADMIN" && user.role !== current.approverRole) {
      throw new Error(`Step "${current.name}" must be decided by role ${current.approverRole}`);
    }
    current.status = decision === "APPROVED" ? "APPROVED" : "REJECTED";

    if (decision !== "APPROVED") {
      const approval = await prisma.approval.update({
        where: { id },
        data: { status: "REJECTED", stepsJson: JSON.stringify(steps), comment, decidedById: user.id, decidedAt: new Date() },
      });
      if (approval.styleId) {
        await logActivity(approval.styleId, user.id, "APPROVAL_DECIDED", `${approval.title} → REJECTED at step "${current.name}"${comment ? `: ${comment}` : ""}`);
        revalidatePath(`/styles/${approval.styleId}`);
        revalidatePath(`/styles/${approval.styleId}/techpack`);
      }
      return;
    }

    const isLast = existing.currentStep >= steps.length - 1;
    const approval = await prisma.approval.update({
      where: { id },
      data: {
        stepsJson: JSON.stringify(steps),
        currentStep: isLast ? existing.currentStep : existing.currentStep + 1,
        approverRole: isLast ? existing.approverRole : steps[existing.currentStep + 1].approverRole,
        status: isLast ? "APPROVED" : "PENDING",
        comment: isLast ? comment : existing.comment,
        decidedById: isLast ? user.id : existing.decidedById,
        decidedAt: isLast ? new Date() : existing.decidedAt,
      },
    });
    if (!isLast) {
      const next = steps[existing.currentStep + 1];
      await notifyRoles(
        [next.approverRole],
        {
          type: "APPROVAL_STEP",
          title: `Approval step ready: ${approval.title}`,
          body: `Step ${existing.currentStep + 2} of ${steps.length}: ${next.name}`,
          link: approval.styleId ? `/styles/${approval.styleId}` : "/inbox",
        },
        user.id,
        user.orgId
      );
    }
    if (approval.styleId) {
      await logActivity(approval.styleId, user.id, "APPROVAL_DECIDED",
        `${approval.title} — step "${current.name}" approved${isLast ? " (final: APPROVED)" : ""}${comment ? `: ${comment}` : ""}`);
      revalidatePath(`/styles/${approval.styleId}`);
      revalidatePath(`/styles/${approval.styleId}/techpack`);
    }
    return;
  }

  // Legacy single-step approval (no template steps).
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
