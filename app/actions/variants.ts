"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { buildSku } from "@/lib/sku";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

/** Regenerate the full color × size variant matrix for a style. */
export async function generateVariants(styleId: number, orgId: number) {
  const style = await prisma.style.findFirst({
    where: { id: styleId, orgId },
    include: { colors: true, sizes: { orderBy: { sortOrder: "asc" } } },
  });
  if (!style) return;
  for (const color of style.colors) {
    for (const size of style.sizes) {
      const sku = buildSku(style.styleNumber, color.code, size.label);
      await prisma.variant.upsert({
        where: { styleId_colorId_sizeId: { styleId, colorId: color.id, sizeId: size.id } },
        create: { styleId, colorId: color.id, sizeId: size.id, sku },
        update: { sku },
      });
    }
  }
  // drop variants whose color/size no longer exist is handled by cascade;
  // drop stale SKUs that no longer match the matrix
  const valid = new Set(
    style.colors.flatMap((c) => style.sizes.map((s) => buildSku(style.styleNumber, c.code, s.label)))
  );
  const all = await prisma.variant.findMany({ where: { styleId } });
  for (const v of all) {
    if (!valid.has(v.sku)) await prisma.variant.delete({ where: { id: v.id } });
  }
}

export async function addColorAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const name = String(formData.get("name") || "").trim();
  const code = String(formData.get("code") || "").trim().toUpperCase();
  if (!name || !code) return;
  const owner = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!owner) return;
  await prisma.styleColor.create({
    data: { styleId, name, code, hex: String(formData.get("hex") || "").trim() },
  });
  await generateVariants(styleId, user.orgId);
  await logActivity(styleId, user.id, "VARIANTS_UPDATED", `Color added: ${name} (${code}) — SKU matrix regenerated`);
  revalidatePath(`/styles/${styleId}`);
}

export async function deleteColorAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const color = await prisma.styleColor.findUnique({ where: { id }, include: { style: true } });
  if (!color || color.style.orgId !== user.orgId) return;
  await prisma.styleColor.delete({ where: { id } });
  await generateVariants(color.styleId, user.orgId);
  await logActivity(color.styleId, user.id, "VARIANTS_UPDATED", `Color removed: ${color.name}`);
  revalidatePath(`/styles/${color.styleId}`);
}

export async function addSizeAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const label = String(formData.get("label") || "").trim().toUpperCase();
  if (!label) return;
  const owner = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!owner) return;
  const count = await prisma.styleSize.count({ where: { styleId } });
  await prisma.styleSize.create({ data: { styleId, label, sortOrder: count } });
  await generateVariants(styleId, user.orgId);
  await logActivity(styleId, user.id, "VARIANTS_UPDATED", `Size added: ${label} — SKU matrix regenerated`);
  revalidatePath(`/styles/${styleId}`);
}

export async function deleteSizeAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const size = await prisma.styleSize.findUnique({ where: { id }, include: { style: true } });
  if (!size || size.style.orgId !== user.orgId) return;
  await prisma.styleSize.delete({ where: { id } });
  await generateVariants(size.styleId, user.orgId);
  await logActivity(size.styleId, user.id, "VARIANTS_UPDATED", `Size removed: ${size.label}`);
  revalidatePath(`/styles/${size.styleId}`);
}

export async function toggleVariantAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const v = await prisma.variant.findUnique({ where: { id }, include: { style: true } });
  if (!v || v.style.orgId !== user.orgId) return;
  await prisma.variant.update({ where: { id }, data: { active: !v.active } });
  revalidatePath(`/styles/${v.styleId}`);
}
