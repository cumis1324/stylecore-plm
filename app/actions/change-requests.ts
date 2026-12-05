"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import { STYLE_STATUSES, CR_ENTITY_TYPES, CR_CHANGE_TYPES } from "@/lib/constants";

async function resolveEntityLabel(
  orgId: number,
  entityType: string,
  entityId: number
): Promise<{ label: string; currentValue: string } | null> {
  if (entityType === "STYLE") {
    const s = await prisma.style.findFirst({ where: { id: entityId, orgId } });
    return s ? { label: `${s.styleNumber} — ${s.name}`, currentValue: "" } : null;
  }
  if (entityType === "SUPPLIER") {
    const s = await prisma.supplier.findFirst({ where: { id: entityId, orgId } });
    return s ? { label: s.name, currentValue: "" } : null;
  }
  if (entityType === "MATERIAL") {
    const m = await prisma.material.findFirst({ where: { id: entityId, orgId } });
    return m ? { label: `${m.code} — ${m.name}`, currentValue: "" } : null;
  }
  if (entityType === "PO") {
    const po = await prisma.purchaseOrder.findFirst({ where: { id: entityId, orgId }, include: { style: true } });
    return po ? { label: `${po.poNumber} (${po.style.styleNumber})`, currentValue: po.status } : null;
  }
  return null;
}

export async function createChangeRequestAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "CHANGE_REQUESTS", "EDIT");
  // The create form submits one combined picker value "TYPE:ID"; the
  // separate entityType / entityId fields are also accepted.
  const combined = String(formData.get("entity") || "");
  const [combinedType, combinedId] = combined.split(":");
  const entityType = String(formData.get("entityType") || combinedType || "STYLE");
  const entityId = Number(formData.get("entityId") || combinedId);
  const changeType = String(formData.get("changeType") || "OTHER");
  if (!CR_ENTITY_TYPES.includes(entityType as (typeof CR_ENTITY_TYPES)[number])) throw new Error("Invalid entity type");
  if (!CR_CHANGE_TYPES.includes(changeType as (typeof CR_CHANGE_TYPES)[number])) throw new Error("Invalid change type");
  const resolved = await resolveEntityLabel(user.orgId, entityType, entityId);
  if (!resolved) throw new Error("Entity not found in your organization");

  // Snapshot the current value server-side for auto-appliable style changes.
  let currentValue = String(formData.get("currentValue") || "").trim();
  let field = String(formData.get("field") || "").trim();
  if (entityType === "STYLE" && changeType === "STATUS") {
    const style = await prisma.style.findFirst({ where: { id: entityId, orgId: user.orgId } });
    currentValue = style?.status ?? currentValue;
    field = field || "Status";
  } else if (entityType === "STYLE" && changeType === "TARGET_PRICE") {
    const style = await prisma.style.findFirst({ where: { id: entityId, orgId: user.orgId } });
    currentValue = style ? String(style.targetPrice) : currentValue;
    field = field || "Target price (USD)";
  }

  const cr = await prisma.changeRequest.create({
    data: {
      orgId: user.orgId,
      entityType,
      entityId,
      entityLabel: resolved.label,
      changeType,
      field,
      currentValue,
      proposedValue: String(formData.get("proposedValue") || "").trim(),
      reason: String(formData.get("reason") || "").trim(),
      status: "PENDING",
      requestedById: user.id,
    },
  });
  await logActivity(null, user.id, "CHANGE_REQUEST_CREATED", `${cr.entityLabel}: ${cr.field || cr.changeType} → ${cr.proposedValue}`, {
    orgId: user.orgId,
    entityType: "CHANGE_REQUEST",
    entityId: cr.id,
  });
  revalidatePath("/change-requests");
}

/**
 * Try to apply an approved change automatically. Returns true when the
 * change was applied to the entity (STYLE status / target price).
 */
async function tryAutoApply(cr: {
  id: number; orgId: number; entityType: string; entityId: number; changeType: string; proposedValue: string;
}, userId: number): Promise<boolean> {
  if (cr.entityType !== "STYLE") return false;
  const style = await prisma.style.findFirst({ where: { id: cr.entityId, orgId: cr.orgId } });
  if (!style) return false;
  if (cr.changeType === "STATUS") {
    const next = cr.proposedValue.trim().toUpperCase();
    if (!STYLE_STATUSES.includes(next as (typeof STYLE_STATUSES)[number])) return false;
    await prisma.style.update({ where: { id: style.id }, data: { status: next } });
    await logActivity(style.id, userId, "STYLE_UPDATED", `Status ${style.status} → ${next} (change request #${cr.id})`);
    return true;
  }
  if (cr.changeType === "TARGET_PRICE") {
    const price = parseFloat(cr.proposedValue);
    if (!Number.isFinite(price) || price < 0) return false;
    await prisma.style.update({ where: { id: style.id }, data: { targetPrice: price } });
    await logActivity(style.id, userId, "STYLE_UPDATED", `Target price ${style.targetPrice} → ${price} (change request #${cr.id})`);
    return true;
  }
  return false;
}

export async function reviewChangeRequestAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "CHANGE_REQUESTS", "EDIT");
  const id = Number(formData.get("id"));
  const decision = String(formData.get("decision") || "");
  const note = String(formData.get("reviewNote") || "").trim();
  const cr = await prisma.changeRequest.findFirst({ where: { id, orgId: user.orgId } });
  if (!cr || cr.status !== "PENDING") return;

  if (decision === "reject") {
    await prisma.changeRequest.update({
      where: { id },
      data: { status: "REJECTED", reviewedById: user.id, reviewNote: note },
    });
    await logActivity(null, user.id, "CHANGE_REQUEST_REJECTED", `#${id} ${cr.entityLabel}${note ? ` — ${note}` : ""}`, {
      orgId: user.orgId, entityType: "CHANGE_REQUEST", entityId: id,
    });
  } else if (decision === "approve") {
    const applied = await tryAutoApply(cr, user.id);
    await prisma.changeRequest.update({
      where: { id },
      data: {
        status: applied ? "APPLIED" : "APPROVED",
        reviewedById: user.id,
        reviewNote: note,
        appliedAt: applied ? new Date() : null,
      },
    });
    await logActivity(null, user.id, applied ? "CHANGE_REQUEST_APPLIED" : "CHANGE_REQUEST_APPROVED", `#${id} ${cr.entityLabel}: ${cr.field || cr.changeType} → ${cr.proposedValue}${note ? ` — ${note}` : ""}`, {
      orgId: user.orgId, entityType: "CHANGE_REQUEST", entityId: id,
    });
  }
  revalidatePath("/change-requests");
  if (cr.entityType === "STYLE") revalidatePath(`/styles/${cr.entityId}`);
}

/** Manual application confirmation for APPROVED requests that cannot auto-apply. */
export async function markChangeRequestAppliedAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "CHANGE_REQUESTS", "EDIT");
  const id = Number(formData.get("id"));
  const cr = await prisma.changeRequest.findFirst({ where: { id, orgId: user.orgId } });
  if (!cr || cr.status !== "APPROVED") return;
  await prisma.changeRequest.update({
    where: { id },
    data: { status: "APPLIED", appliedAt: new Date() },
  });
  await logActivity(null, user.id, "CHANGE_REQUEST_APPLIED", `#${id} ${cr.entityLabel} marked applied manually`, {
    orgId: user.orgId, entityType: "CHANGE_REQUEST", entityId: id,
  });
  revalidatePath("/change-requests");
}
