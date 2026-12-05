"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

function parseDate(v: FormDataEntryValue | null): Date | null {
  const s = String(v || "").trim();
  return s ? new Date(s) : null;
}

export async function createStyleAction(formData: FormData) {
  const user = await requireUser();
  const style = await prisma.style.create({
    data: {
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
  revalidatePath("/styles");
  redirect(`/styles/${style.id}`);
}

export async function updateStyleAction(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const existing = await prisma.style.findUnique({ where: { id } });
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
  }
  revalidatePath(`/styles/${id}`);
  revalidatePath("/styles");
  redirect(`/styles/${id}`);
}

export async function deleteStyleAction(formData: FormData) {
  await requireUser();
  const id = Number(formData.get("id"));
  await prisma.style.delete({ where: { id } });
  revalidatePath("/styles");
  redirect("/styles");
}

export async function addBomLineAction(formData: FormData) {
  const user = await requireUser();
  const styleId = Number(formData.get("styleId"));
  const materialId = Number(formData.get("materialId"));
  const material = await prisma.material.findUnique({ where: { id: materialId } });
  if (!material) throw new Error("Material not found");
  const priceOverride = String(formData.get("unitPrice") || "").trim();
  await prisma.bomLine.create({
    data: {
      styleId,
      materialId,
      placement: String(formData.get("placement") || "").trim(),
      quantity: parseFloat(String(formData.get("quantity") || "1")) || 1,
      unit: material.unit,
      unitPrice: priceOverride ? parseFloat(priceOverride) : material.unitPrice,
      notes: String(formData.get("notes") || "").trim(),
    },
  });
  await logActivity(styleId, user.id, "BOM_UPDATED", `BOM line added: ${material.name}`);
  revalidatePath(`/styles/${styleId}`);
  revalidatePath(`/styles/${styleId}/techpack`);
}

export async function deleteBomLineAction(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  const line = await prisma.bomLine.findUnique({ where: { id }, include: { material: true } });
  if (!line) return;
  await prisma.bomLine.delete({ where: { id } });
  await logActivity(line.styleId, user.id, "BOM_UPDATED", `BOM line removed: ${line.material.name}`);
  revalidatePath(`/styles/${line.styleId}`);
  revalidatePath(`/styles/${line.styleId}/techpack`);
}

export async function addCommentAction(formData: FormData) {
  const user = await requireUser();
  const styleId = Number(formData.get("styleId"));
  const body = String(formData.get("body") || "").trim();
  if (!body) return;
  await prisma.comment.create({ data: { styleId, userId: user.id, body } });
  await logActivity(styleId, user.id, "COMMENT_ADDED", body.slice(0, 120));
  revalidatePath(`/styles/${styleId}`);
}

export async function updateTechPackAction(formData: FormData) {
  const user = await requireUser();
  const styleId = Number(formData.get("styleId"));
  const construction = String(formData.get("construction") || "").trim();
  const careInstructions = String(formData.get("careInstructions") || "").trim();
  const tp = await prisma.techPack.upsert({
    where: { styleId },
    create: { styleId, construction, careInstructions },
    update: { construction, careInstructions },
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
  await logActivity(styleId, user.id, "TECHPACK_UPDATED", "Tech pack specs / measurements updated");
  revalidatePath(`/styles/${styleId}/techpack`);
  redirect(`/styles/${styleId}/techpack`);
}
