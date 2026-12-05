"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  createPurposeToken, createSessionToken, getCurrentUser, verifyPurposeToken,
  PENDING_2FA_COOKIE, SESSION_COOKIE,
} from "@/lib/auth";
import { verifyTotp } from "@/lib/totp";
import { logActivity } from "@/lib/activity";
import { passwordPolicyMessage } from "@/lib/password";
import { seedDefaultPermissions } from "@/lib/permissions";

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MINUTES = 15;

async function startSession(user: { id: number; role: string; orgId: number; supplierId: number | null }) {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const user = await prisma.user.findUnique({ where: { email } });

  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    const mins = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000));
    redirect(`/login?error=${encodeURIComponent(`Account temporarily locked after repeated failed sign-ins. Try again in ${mins} minute(s).`)}`);
  }
  if (!user || !user.active || !bcrypt.compareSync(password, user.password)) {
    if (user && user.active) {
      const failed = user.failedLogins + 1;
      const lock = failed >= MAX_FAILED_LOGINS;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLogins: lock ? 0 : failed,
          lockedUntil: lock ? new Date(Date.now() + LOCKOUT_MINUTES * 60000) : user.lockedUntil,
        },
      });
      if (lock) {
        await logActivity(null, user.id, "ACCOUNT_LOCKED", `${user.email} locked for ${LOCKOUT_MINUTES} minutes after ${MAX_FAILED_LOGINS} failed sign-ins`, { orgId: user.orgId, entityType: "USER", entityId: user.id });
        redirect(`/login?error=${encodeURIComponent(`Too many failed sign-ins. This account is locked for ${LOCKOUT_MINUTES} minutes.`)}`);
      }
    }
    redirect("/login?error=Invalid+email+or+password");
  }
  if (user.failedLogins !== 0 || user.lockedUntil) {
    await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  }
  // V6: when TOTP 2FA is enabled, the password step only issues a
  // short-lived pending token — the full session starts after the code
  // is verified on /login/verify. Applies to every role, incl. SUPPLIER.
  if (user.totpEnabled && user.totpSecret) {
    const store = await cookies();
    store.set(PENDING_2FA_COOKIE, createPurposeToken("2fa", { uid: user.id }, 10 * 60 * 1000), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 10 * 60,
    });
    redirect("/login/verify");
  }
  await startSession(user);
  await logActivity(null, user.id, "LOGIN", `${user.name} signed in`, { orgId: user.orgId, entityType: "USER", entityId: user.id });
  redirect(user.role === "SUPPLIER" ? "/portal" : "/");
}

/** Complete a pending 2FA login: verify the TOTP code, then start the real session. */
export async function verifyTwoFactorAction(formData: FormData) {
  const store = await cookies();
  const pending = verifyPurposeToken<{ uid: number }>(store.get(PENDING_2FA_COOKIE)?.value, "2fa");
  if (!pending) redirect("/login?error=Your+two-factor+sign-in+expired.+Sign+in+again.");
  const user = await prisma.user.findUnique({ where: { id: pending!.uid } });
  if (!user || !user.active || !user.totpEnabled || !user.totpSecret) {
    store.delete(PENDING_2FA_COOKIE);
    redirect("/login?error=Two-factor+sign-in+is+no+longer+available+for+this+account.");
  }
  const code = String(formData.get("code") || "");
  if (!verifyTotp(user!.totpSecret!, code)) {
    redirect("/login/verify?error=That+code+is+not+valid.+Check+your+authenticator+app+and+try+again.");
  }
  store.delete(PENDING_2FA_COOKIE);
  await startSession(user!);
  await logActivity(null, user!.id, "LOGIN_2FA", `${user!.name} completed two-factor sign-in`, { orgId: user!.orgId, entityType: "USER", entityId: user!.id });
  redirect(user!.role === "SUPPLIER" ? "/portal" : "/");
}

export async function logoutAction() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}

function slugify(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return base || "org";
}

/** Self-service registration: creates a new organization + its first admin user. */
export async function registerAction(formData: FormData) {
  const orgName = String(formData.get("orgName") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const fail = (msg: string) => redirect(`/register?error=${encodeURIComponent(msg)}`);
  if (!orgName || !name || !email) fail("Organization name, your name and email are required.");
  const policyError = passwordPolicyMessage(password);
  if (policyError) fail(policyError);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) fail("An account with this email already exists. Sign in instead.");

  let slug = slugify(orgName);
  if (await prisma.organization.findUnique({ where: { slug } })) {
    slug = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  const org = await prisma.organization.create({ data: { name: orgName, slug } });
  const user = await prisma.user.create({
    data: {
      orgId: org.id,
      name,
      email,
      password: bcrypt.hashSync(password, 10),
      role: "ADMIN",
    },
  });
  await seedDefaultPermissions(org.id);
  await logActivity(null, user.id, "ORG_REGISTERED", `Organization "${orgName}" created with admin ${email}`, { orgId: org.id, entityType: "ORGANIZATION", entityId: org.id });
  await startSession(user);
  redirect("/?welcome=1");
}

/** Change own password (all roles). Enforces the password policy. */
export async function changePasswordAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const current = String(formData.get("currentPassword") || "");
  const next = String(formData.get("newPassword") || "");
  const confirm = String(formData.get("confirmPassword") || "");
  const fail = (msg: string) => redirect(`/settings/password?error=${encodeURIComponent(msg)}`);
  if (!bcrypt.compareSync(current, user.password)) fail("Current password is incorrect.");
  if (next !== confirm) fail("New password and confirmation do not match.");
  const policyError = passwordPolicyMessage(next);
  if (policyError) fail(policyError);
  await prisma.user.update({ where: { id: user.id }, data: { password: bcrypt.hashSync(next, 10) } });
  await logActivity(null, user.id, "PASSWORD_CHANGED", `${user.name} changed their password`, { orgId: user.orgId, entityType: "USER", entityId: user.id });
  redirect("/settings/password?saved=1");
}
