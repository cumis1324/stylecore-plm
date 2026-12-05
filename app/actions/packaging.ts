"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import { PROOF_STATUS_LABELS } from "@/lib/constants";

function logLine(userName: string, text: string): string {
  const when = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  return `[${when}] ${userName}: ${text}`;
}

export async function createPackagingItemAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) throw new Error("Style not found");
  const item = await prisma.packagingItem.create({
    data: {
      styleId,
      type: String(formData.get("type") || "OTHER"),
      name: String(formData.get("name") || "Packaging item").trim(),
      spec: String(formData.get("spec") || "").trim(),
    },
  });
  const comment = String(formData.get("comment") || "").trim();
  await prisma.packagingProof.create({
    data: {
      itemId: item.id,
      version: 1,
      status: String(formData.get("proofStatus") || "DRAFT"),
      comments: comment ? logLine(user.name, comment) : logLine(user.name, "Artwork v1 created."),
      createdById: user.id,
    },
  });
  await logActivity(styleId, user.id, "PACKAGING_ADDED", `${item.name} (${item.type}) added with artwork v1`);
  revalidatePath(`/styles/${styleId}`);
}

export async function deletePackagingItemAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const item = await prisma.packagingItem.findUnique({ where: { id }, include: { style: true } });
  if (!item || item.style.orgId !== user.orgId) return;
  await prisma.packagingItem.delete({ where: { id } });
  await logActivity(item.styleId, user.id, "PACKAGING_REMOVED", `${item.name} removed`);
  revalidatePath(`/styles/${item.styleId}`);
}

/** Add a new artwork proof version to a packaging item. */
export async function addProofVersionAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const itemId = Number(formData.get("itemId"));
  const item = await prisma.packagingItem.findUnique({ where: { id: itemId }, include: { proofs: true, style: true } });
  if (!item || item.style.orgId !== user.orgId) return;
  const version = item.proofs.length ? Math.max(...item.proofs.map((p) => p.version)) + 1 : 1;
  const status = String(formData.get("status") || "IN_PROOF");
  const comment = String(formData.get("comment") || "").trim();
  await prisma.packagingProof.create({
    data: {
      itemId,
      version,
      status,
      comments: logLine(user.name, comment || `Artwork v${version} submitted (${PROOF_STATUS_LABELS[status] ?? status}).`),
      createdById: user.id,
    },
  });
  await logActivity(item.styleId, user.id, "ARTWORK_VERSION", `${item.name} artwork v${version} — ${status}`);
  revalidatePath(`/styles/${item.styleId}`);
}

/** Update a proof version's status and append a comment to its thread. */
export async function updateProofAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const proof = await prisma.packagingProof.findUnique({ where: { id }, include: { item: { include: { style: true } } } });
  if (!proof || proof.item.style.orgId !== user.orgId) return;
  const status = String(formData.get("status") || proof.status);
  const comment = String(formData.get("comment") || "").trim();
  const lines = [
    ...(status !== proof.status ? [logLine(user.name, `Status ${PROOF_STATUS_LABELS[proof.status] ?? proof.status} → ${PROOF_STATUS_LABELS[status] ?? status}.`)] : []),
    ...(comment ? [logLine(user.name, comment)] : []),
  ];
  await prisma.packagingProof.update({
    where: { id },
    data: {
      status,
      comments: lines.length ? [proof.comments, ...lines].filter(Boolean).join("\n") : proof.comments,
    },
  });
  await logActivity(proof.item.styleId, user.id, "ARTWORK_UPDATED", `${proof.item.name} v${proof.version} → ${status}`);
  revalidatePath(`/styles/${proof.item.styleId}`);
}
