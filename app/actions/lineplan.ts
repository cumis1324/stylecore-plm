"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";

function num(v: FormDataEntryValue | null, fallback = 0): number {
  const n = parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : fallback;
}

export async function upsertLinePlanAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const season = String(formData.get("season"));
  const brand = String(formData.get("brand"));
  await prisma.linePlan.upsert({
    where: { orgId_season_brand: { orgId: user.orgId, season, brand } },
    create: {
      orgId: user.orgId,
      season, brand,
      targetStyles: Math.round(num(formData.get("targetStyles"))),
      targetUnits: Math.round(num(formData.get("targetUnits"))),
      budget: num(formData.get("budget")),
      notes: String(formData.get("notes") || "").trim(),
    },
    update: {
      targetStyles: Math.round(num(formData.get("targetStyles"))),
      targetUnits: Math.round(num(formData.get("targetUnits"))),
      budget: num(formData.get("budget")),
      notes: String(formData.get("notes") || "").trim(),
    },
  });
  revalidatePath("/line-plan");
}

export async function deleteLinePlanAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.linePlan.findFirst({ where: { id, orgId: user.orgId } });
  if (!existing) return;
  await prisma.linePlan.delete({ where: { id } });
  revalidatePath("/line-plan");
}
