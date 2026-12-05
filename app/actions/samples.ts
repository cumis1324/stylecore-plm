"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import { notifyRoles } from "@/lib/notify";
import { fireWebhook } from "@/lib/webhooks";
import { evaluatePoint, overallResult, parseTolerance, specForSize, type PointResult } from "@/lib/measurements";

export async function createSampleAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "SAMPLES", "EDIT");
  const styleId = Number(formData.get("styleId"));
  const style = await prisma.style.findFirst({ where: { id: styleId, orgId: user.orgId } });
  if (!style) throw new Error("Style not found");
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
  const existing = await prisma.sample.findUnique({ where: { id }, include: { style: true } });
  if (!existing || existing.style.orgId !== user.orgId) throw new Error("Sample not found");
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
    const style = await prisma.style.findFirst({ where: { id: existing.styleId, orgId: user.orgId } });
    await notifyRoles(
      ["ADMIN", "MERCHANDISER"],
      {
        type: "SAMPLE_STATUS",
        title: `Sample ${existing.type} → ${newStatus}`,
        body: style ? `${style.styleNumber} — ${style.name}` : `Style #${existing.styleId}`,
        link: "/samples",
      },
      user.id,
      user.orgId
    );
    await fireWebhook(user.orgId, "sample.status_changed", {
      id: existing.id, styleId: existing.styleId, type: existing.type,
      previousStatus: existing.status, status: newStatus,
    });
  }
  revalidatePath("/samples");
  revalidatePath(`/styles/${existing.styleId}`);
}

/**
 * Save measured values for a sample against its style's tech-pack points.
 * Form arrays: measurementId[], actual[] (blank actual = point not measured).
 * Spec + tolerance are re-derived server-side from the tech pack for the
 * sample's size, so the stored snapshot always matches the current spec.
 * Existing entries for the sample are replaced.
 */
export async function saveSampleMeasurementsAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "SAMPLES", "EDIT");
  const sampleId = Number(formData.get("sampleId"));
  const sample = await prisma.sample.findUnique({
    where: { id: sampleId },
    include: { style: { include: { techPack: { include: { measurements: true } } } } },
  });
  if (!sample || sample.style.orgId !== user.orgId) throw new Error("Sample not found");
  const points = sample.style.techPack?.measurements ?? [];
  const actuals = formData.getAll("actual").map(String);
  const ids = formData.getAll("measurementId").map(String);

  const results: PointResult[] = [];
  const rows: {
    measurementId: number; pointName: string; specValue: number; tolerance: number; actualValue: number; result: PointResult;
  }[] = [];
  for (let i = 0; i < ids.length; i++) {
    const raw = (actuals[i] ?? "").trim();
    if (raw === "") continue;
    const actual = parseFloat(raw);
    if (!Number.isFinite(actual)) continue;
    const point = points.find((p) => p.id === Number(ids[i]));
    if (!point) continue;
    const spec = specForSize(point, sample.size);
    if (spec === null) continue;
    const tolerance = parseTolerance(point.tolerance);
    const result = evaluatePoint(spec, tolerance, actual);
    results.push(result);
    rows.push({ measurementId: point.id, pointName: point.point, specValue: spec, tolerance, actualValue: actual, result });
  }

  await prisma.sampleMeasurement.deleteMany({ where: { sampleId } });
  for (const r of rows) {
    await prisma.sampleMeasurement.create({
      data: { sampleId, sizeLabel: sample.size, ...r },
    });
  }
  const overall = overallResult(results);
  await logActivity(
    sample.styleId,
    user.id,
    "SAMPLE_MEASURED",
    `${sample.type} sample measurements saved: ${rows.length} point(s)${overall ? `, overall ${overall}` : ""} (${rows.filter((r) => r.result === "FAIL").length} failed)`
  );
  revalidatePath("/samples");
  revalidatePath(`/styles/${sample.styleId}`);
}

export async function deleteSampleAction(formData: FormData) {
  const user = await requireUser();
  await assertPermission(user, "SAMPLES", "EDIT");
  const id = Number(formData.get("id"));
  const existing = await prisma.sample.findUnique({ where: { id }, include: { style: true } });
  if (!existing || existing.style.orgId !== user.orgId) throw new Error("Sample not found");
  await prisma.sample.delete({ where: { id } });
  revalidatePath("/samples");
  redirect("/samples");
}
