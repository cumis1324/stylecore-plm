"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { newTotpSecret, verifyTotp } from "@/lib/totp";

const BASE = "/settings/security";

/** Step 1 of enrollment: generate a secret (not yet enabled) and show the QR code. */
export async function startTotpEnrollmentAction() {
  const user = await requireUser();
  if (user.totpEnabled) redirect(BASE);
  await prisma.user.update({
    where: { id: user.id },
    data: { totpSecret: newTotpSecret(), totpEnabled: false },
  });
  redirect(BASE);
}

/** Step 2 of enrollment: prove possession of the secret with a current code, then enable. */
export async function confirmTotpEnrollmentAction(formData: FormData) {
  const user = await requireUser();
  const code = String(formData.get("code") || "");
  if (!user.totpSecret || user.totpEnabled) redirect(BASE);
  if (!verifyTotp(user.totpSecret, code)) {
    redirect(`${BASE}?error=${encodeURIComponent("That code is not valid. Scan the QR code, then enter the current 6-digit code.")}`);
  }
  await prisma.user.update({ where: { id: user.id }, data: { totpEnabled: true } });
  await logActivity(null, user.id, "TOTP_ENABLED", `${user.name} enabled two-factor authentication`, {
    orgId: user.orgId, entityType: "USER", entityId: user.id,
  });
  redirect(`${BASE}?saved=enabled`);
}

/** Disable 2FA — requires a current valid code. */
export async function disableTotpAction(formData: FormData) {
  const user = await requireUser();
  const code = String(formData.get("code") || "");
  if (!user.totpEnabled || !user.totpSecret) redirect(BASE);
  if (!verifyTotp(user.totpSecret!, code)) {
    redirect(`${BASE}?error=${encodeURIComponent("That code is not valid, so two-factor authentication stays on.")}`);
  }
  await prisma.user.update({ where: { id: user.id }, data: { totpEnabled: false, totpSecret: null } });
  await logActivity(null, user.id, "TOTP_DISABLED", `${user.name} disabled two-factor authentication`, {
    orgId: user.orgId, entityType: "USER", entityId: user.id,
  });
  redirect(`${BASE}?saved=disabled`);
}
