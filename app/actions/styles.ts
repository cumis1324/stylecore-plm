"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import { duplicateStyle } from "@/lib/duplicate";
import { checkStyleLimit } from "@/lib/plans";
import { extractMentions } from "@/lib/mentions";
import { notifyMentions } from "@/lib/notify";
import { fireWebhook } from "@/lib/webhooks";

function parseDate(v: FormDataEntryValue | null): Date | null {
  const s = String(v || "").trim();
  return s ? new Date(s) : null;
}

export async function createStyleAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const limitError = await checkStyleLimit(user.orgId);
  if (limitError) redirect(`/styles/new?error=${encodeURIComponent(limitError)}`);
  const style = await prisma.style.create({
    data: {
      orgId: user.orgId,
      styleNumber: String(formData.get("styleNumber")).trim(),
      name: String(formData.get("name")).trim(),
      brand: String(formData.get("brand")),
      season: String(formData.get("season")),
      category: String(formData.get("category")),
      status: String(formData.get("status") || "CONCEPT"),
      description: String(formData.get("description") || "").trim(),
      targetPrice: parseFloat(String(formData.get("targetPrice") || "0")) || 0,
      laborCost: parseFloat(String(formData.get("laborCost") || "0")) || 0,
      overheadCost: parseFloat(String(formData.get("overheadCost") || "0")) || 0,
      targetDate: parseDate(formData.get("targetDate")),
    },
  });
  await prisma.techPack.create({ data: { styleId: style.id } });
  await logActivity(style.id, user.id, "STYLE_CREATED", `Style ${style.styleNumber} created`);
  await fireWebhook(user.orgId, "style.created", {
    id: style.id, styleNumber: style.styleNumber, name: style.name, status: style.status,
  });
  revalidatePath("/styles");
  redirect(`/styles/${style.id}`);
}

export async function updateStyleAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.style.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Style not found");
  const newStatus = String(formData.get("status"));
  const style = await prisma.style.update({
    where: { id },
    data: {
      styleNumber: String(formData.get("styleNumber")).trim(),
      name: String(formData.get("name")).trim(),
      brand: String(formData.get("brand")),
      season: String(formData.get("season")),
      category: String(formData.get("category")),
      status: newStatus,
      description: String(formData.get("description") || "").trim(),
      targetPrice: parseFloat(String(formData.get("targetPrice") || "0")) || 0,
      laborCost: parseFloat(String(formData.get("laborCost") || "0")) || 0,
      overheadCost: parseFloat(String(formData.get("overheadCost") || "0")) || 0,
      targetDate: parseDate(formData.get("targetDate")),
      actualDate: parseDate(formData.get("actualDate")),
    },
  });
  await logActivity(id, user.id, "STYLE_UPDATED", `Style ${style.styleNumber} updated`);
  if (existing.status !== newStatus) {
    await logActivity(id, user.id, "STATUS_CHANGED", `Status changed ${existing.status} → ${newStatus}`);
    await fireWebhook(user.orgId, "style.status_changed", {
      id: style.id, styleNumber: style.styleNumber, name: style.name,
      previousStatus: existing.status, status: newStatus,
    });
  }
  revalidatePath(`/styles/${id}`);
  revalidatePath("/styles");
  redirect(`/styles/${id}`);
}

export async function deleteStyleAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.style.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) throw new Error("Style not found");
  await prisma.style.delete({ where: { id } });
  revalidatePath("/styles");
  redirect("/styles");
}

/** Bulk operations from the styles list: status change, archive, unarchive, delete. */
export async function bulkStylesAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const ids = formData.getAll("ids").map((v) => Number(v)).filter((n) => Number.isFinite(n) && n > 0);
  const op = String(formData.get("bulkOp") || "");
  if (ids.length === 0 || !op) redirect("/styles");
  if (op.startsWith("STATUS:")) {
    const status = op.slice("STATUS:".length);
    await prisma.style.updateMany({ where: { id: { in: ids }, orgId: user.orgId }, data: { status } });
    for (const id of ids) {
      await logActivity(id, user.id, "STATUS_CHANGED", `Bulk status change → ${status}`);
    }
  } else if (op === "ARCHIVE") {
    await prisma.style.updateMany({ where: { id: { in: ids }, orgId: user.orgId }, data: { archived: true } });
  } else if (op === "UNARCHIVE") {
    await prisma.style.updateMany({ where: { id: { in: ids }, orgId: user.orgId }, data: { archived: false } });
  } else if (op === "DELETE") {
    await prisma.style.deleteMany({ where: { id: { in: ids }, orgId: user.orgId } });
  }
  revalidatePath("/styles");
  revalidatePath("/");
  redirect("/styles");
}

/** Deep-copy a style ("duplicate" / create-from-template). See lib/duplicate.ts. */
export async function duplicateStyleAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const source = await prisma.style.findFirst({ where: { id, orgId: user.orgId } });
  if (!source) throw new Error("Style not found");
  const limitError = await checkStyleLimit(user.orgId);
  if (limitError) redirect(`/styles/${id}?error=${encodeURIComponent(limitError)}`);
  const copy = await duplicateStyle(id, user.id, user.orgId);
  if (!copy) throw new Error("Style not found");
  revalidatePath("/styles");
  redirect(`/styles/${copy.id}`);
}

/** Bump the BOM version of a style and store a JSON snapshot of its lines. */
async function snapshotBom(styleId: number, userId: number, note: string) {
  const style = await prisma.style.update({
    where: { id: styleId },
    data: { bomVersion: { increment: 1 } },
    include: { bomLines: { include: { material: true } } },
  });
  await prisma.versionHistory.create({
    data: {
      entityType: "BOM",
      entityId: styleId,
      styleId,
      version: style.bomVersion,
      snapshot: JSON.stringify(
        style.bomLines.map((l) => ({
          material: l.material.code, placement: l.placement, quantity: l.quantity,
          unit: l.unit, unitPrice: l.unitPrice, colorScope: l.colorScope,
          sizeScope: l.sizeScope, wastePct: l.wastePct,
        }))
      ),
      note,
      userId,
    },
  });
  return style.bomVersion;
}

export async function addBomLineAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const materialId = Number(formData.get("materialId"));
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) throw new Error("Style not found");
  const material = await prisma.material.findFirst({ where: { id: materialId, orgId: user.orgId } });
  if (!material) throw new Error("Material not found");
  const priceOverride = String(formData.get("unitPrice") || "").trim();
  await prisma.bomLine.create({
    data: {
      styleId,
      materialId,
      placement: String(formData.get("placement") || "").trim(),
      colorScope: String(formData.get("colorScope") || "ALL").trim() || "ALL",
      sizeScope: String(formData.get("sizeScope") || "ALL").trim() || "ALL",
      wastePct: parseFloat(String(formData.get("wastePct") || "0")) || 0,
      quantity: parseFloat(String(formData.get("quantity") || "1")) || 1,
      unit: material.unit,
      unitPrice: priceOverride ? parseFloat(priceOverride) : material.unitPrice,
      notes: String(formData.get("notes") || "").trim(),
    },
  });
  const v = await snapshotBom(styleId, user.id, `BOM line added: ${material.name}`);
  await logActivity(styleId, user.id, "BOM_UPDATED", `BOM line added: ${material.name} (BOM v${v})`);
  revalidatePath(`/styles/${styleId}`);
  revalidatePath(`/styles/${styleId}/techpack`);
}

export async function deleteBomLineAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const line = await prisma.bomLine.findUnique({ where: { id }, include: { material: true, style: true } });
  if (!line || line.style.orgId !== user.orgId) return;
  await prisma.bomLine.delete({ where: { id } });
  const v = await snapshotBom(line.styleId, user.id, `BOM line removed: ${line.material.name}`);
  await logActivity(line.styleId, user.id, "BOM_UPDATED", `BOM line removed: ${line.material.name} (BOM v${v})`);
  revalidatePath(`/styles/${line.styleId}`);
  revalidatePath(`/styles/${line.styleId}/techpack`);
}

export async function addCommentAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) throw new Error("Style not found");
  const body = String(formData.get("body") || "").trim();
  if (!body) return;
  const comment = await prisma.comment.create({ data: { styleId, userId: user.id, body } });
  await logActivity(styleId, user.id, "COMMENT_ADDED", body.slice(0, 120));
  // @mentions: notify mentioned org users (excluding the author)
  const orgUsers = await prisma.user.findMany({
    where: { orgId: user.orgId, active: true },
    select: { id: true, name: true },
  });
  const mentioned = extractMentions(body, orgUsers).filter((id) => id !== user.id);
  if (mentioned.length > 0) {
    await notifyMentions(mentioned, {
      commentId: comment.id,
      styleLabel: `${style.styleNumber} — ${style.name}`,
      authorName: user.name,
      excerpt: body.slice(0, 140),
      styleId,
    });
  }
  revalidatePath(`/styles/${styleId}`);
}

export async function updateTechPackAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) throw new Error("Style not found");
  const construction = String(formData.get("construction") || "").trim();
  const careInstructions = String(formData.get("careInstructions") || "").trim();
  const existingTp = await prisma.techPack.findUnique({ where: { styleId } });
  const tp = await prisma.techPack.upsert({
    where: { styleId },
    create: { styleId, construction, careInstructions, version: 1 },
    update: { construction, careInstructions, version: { increment: 1 } },
  });
  // measurements: rows submitted as point[], sizeS[], sizeM[], sizeL[], tolerance[]
  const points = formData.getAll("point").map(String);
  await prisma.measurement.deleteMany({ where: { techPackId: tp.id } });
  const sizeS = formData.getAll("sizeS").map(String);
  const sizeM = formData.getAll("sizeM").map(String);
  const sizeL = formData.getAll("sizeL").map(String);
  const tolerances = formData.getAll("tolerance").map(String);
  for (let i = 0; i < points.length; i++) {
    if (!points[i].trim()) continue;
    await prisma.measurement.create({
      data: {
        techPackId: tp.id,
        point: points[i].trim(),
        sizeS: sizeS[i] || "",
        sizeM: sizeM[i] || "",
        sizeL: sizeL[i] || "",
        tolerance: tolerances[i] || "±0.5",
      },
    });
  }
  if (existingTp) {
    const saved = await prisma.measurement.findMany({ where: { techPackId: tp.id } });
    await prisma.versionHistory.create({
      data: {
        entityType: "TECHPACK",
        entityId: tp.id,
        styleId,
        version: tp.version,
        snapshot: JSON.stringify({ construction, careInstructions, measurements: saved }),
        note: "Tech pack saved from editor",
        userId: user.id,
      },
    });
  }
  await logActivity(styleId, user.id, "TECHPACK_UPDATED", `Tech pack updated (v${tp.version})`);
  revalidatePath(`/styles/${styleId}/techpack`);
  redirect(`/styles/${styleId}/techpack`);
}
