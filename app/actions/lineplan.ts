"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { duplicateStyle } from "@/lib/duplicate";
import { checkStyleLimit } from "@/lib/plans";
import { logActivity } from "@/lib/activity";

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

/**
 * Season carryover (V6): deep-copy every style of a source season (+brand,
 * or one LinePlan's season/brand) into a target season as fresh CONCEPT
 * styles — BOM, colors/sizes/variants (SKUs regenerated) and tech pack with
 * measurements are copied; samples, milestones and approvals are not.
 * Style numbers stay the same where possible; because styleNumber is unique
 * per org, collisions receive a "-C1", "-C2"… suffix. The plan style limit
 * is respected: once it is hit, remaining styles are skipped and reported.
 * Result is reported back to /line-plan via query params.
 */
export async function carryoverSeasonAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "STYLES", "EDIT");
  const planId = String(formData.get("linePlanId") || "");
  let sourceSeason = String(formData.get("sourceSeason") || "");
  let sourceBrand = String(formData.get("sourceBrand") || "");
  const targetSeason = String(formData.get("targetSeason") || "");
  if (planId) {
    const plan = await prisma.linePlan.findFirst({ where: { id: Number(planId), orgId: user.orgId } });
    if (plan) {
      sourceSeason = plan.season;
      sourceBrand = plan.brand;
    }
  }
  if (!sourceSeason || !targetSeason || sourceSeason === targetSeason) {
    redirect(`/line-plan?coError=${encodeURIComponent("Pick a source and a different target season.")}`);
  }
  const sources = await prisma.style.findMany({
    where: {
      orgId: user.orgId,
      season: sourceSeason,
      ...(sourceBrand ? { brand: sourceBrand } : {}),
      archived: false,
    },
    orderBy: { styleNumber: "asc" },
  });

  let copied = 0;
  const skipped: string[] = [];
  let limitHit = false;
  for (const src of sources) {
    if (limitHit) {
      skipped.push(`${src.styleNumber}: plan style limit reached`);
      continue;
    }
    const limitMsg = await checkStyleLimit(user.orgId);
    if (limitMsg) {
      limitHit = true;
      skipped.push(`${src.styleNumber}: plan style limit reached`);
      continue;
    }
    const copy = await duplicateStyle(src.id, user.id, user.orgId, {
      season: targetSeason,
      styleNumber: src.styleNumber,
      name: src.name,
      activityDetail: `Season carryover from ${src.styleNumber} (${sourceSeason} → ${targetSeason})`,
    });
    if (copy) copied++;
    else skipped.push(`${src.styleNumber}: source not found`);
  }
  await logActivity(null, user.id, "SEASON_CARRYOVER", `${sourceSeason}${sourceBrand ? ` / ${sourceBrand}` : ""} → ${targetSeason}: copied ${copied}, skipped ${skipped.length}`, {
    orgId: user.orgId,
    entityType: "LINEPLAN",
  });
  revalidatePath("/line-plan");
  revalidatePath("/styles");
  const params = new URLSearchParams({
    coCopied: String(copied),
    coSkipped: String(skipped.length),
    coFrom: sourceSeason,
    coTo: targetSeason,
  });
  if (skipped.length > 0) params.set("coDetail", skipped.join("; "));
  redirect(`/line-plan?${params.toString()}`);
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
