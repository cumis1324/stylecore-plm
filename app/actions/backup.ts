"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { importOrgData } from "@/lib/backup";

/** Admin-only restore: replaces the organization's tenant data with a backup file's contents. */
export async function restoreBackupAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN: admin only");
  const confirm = String(formData.get("confirm") || "");
  if (confirm !== "RESTORE") {
    redirect(`/settings/backup?error=${encodeURIComponent("Type RESTORE in the confirmation box to continue.")}`);
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    redirect(`/settings/backup?error=${encodeURIComponent("Choose a backup JSON file first.")}`);
  }
  let payload: { app?: string; data?: Record<string, Record<string, unknown>[]> };
  try {
    payload = JSON.parse(await file.text());
  } catch {
    redirect(`/settings/backup?error=${encodeURIComponent("That file is not valid JSON.")}`);
  }
  if (payload!.app !== "stylecore-plm" || !payload!.data) {
    redirect(`/settings/backup?error=${encodeURIComponent("That file is not a StyleCore PLM backup.")}`);
  }
  let counts: { styles: number; materials: number; suppliers: number } | null = null;
  let failure: string | null = null;
  try {
    counts = await importOrgData(user.orgId, user.id, payload!);
  } catch (e) {
    failure = e instanceof Error ? e.message : "unknown error";
  }
  if (failure || !counts) {
    redirect(`/settings/backup?error=${encodeURIComponent(`Restore failed and was rolled back: ${failure ?? "unknown error"}`)}`);
  }
  const done = counts!;
  await logActivity(null, user.id, "BACKUP_RESTORED", `Backup restored: ${done.styles} styles, ${done.materials} materials, ${done.suppliers} suppliers`, {
    orgId: user.orgId,
    entityType: "ORGANIZATION",
    entityId: user.orgId,
  });
  redirect(`/settings/backup?saved=${encodeURIComponent(`Restore complete: ${done.styles} styles, ${done.materials} materials, ${done.suppliers} suppliers imported.`)}`);
}
