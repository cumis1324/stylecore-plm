"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { passwordPolicyMessage } from "@/lib/password";
import { PERMISSION_MODULES, type PermissionLevel } from "@/lib/permissions";
import { ROLES } from "@/lib/constants";
import { checkUserLimit } from "@/lib/plans";

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN: admin only");
  return user;
}

export async function createUserAction(formData: FormData) {
  const admin = await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const role = String(formData.get("role") || "MERCHANDISER");
  const password = String(formData.get("password") || "");
  const supplierIdRaw = String(formData.get("supplierId") || "");
  const fail = (msg: string): never => redirect(`/settings/users?error=${encodeURIComponent(msg)}`);
  const limitError = await checkUserLimit(admin.orgId);
  if (limitError) fail(limitError);
  if (!name || !email) fail("Name and email are required.");
  if (!(ROLES as readonly string[]).includes(role)) fail("Unknown role.");
  const policyError = passwordPolicyMessage(password);
  if (policyError) fail(policyError);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) fail("A user with this email already exists.");
  let supplierId: number | null = null;
  if (role === "SUPPLIER" && supplierIdRaw) {
    const supplier = await prisma.supplier.findFirst({ where: { id: Number(supplierIdRaw), orgId: admin.orgId } });
    if (!supplier) redirect(`/settings/users?error=${encodeURIComponent("Supplier not found in your organization.")}`);
    supplierId = supplier!.id;
  }
  const user = await prisma.user.create({
    data: { orgId: admin.orgId, name, email, role, supplierId, password: bcrypt.hashSync(password, 10) },
  });
  await logActivity(null, admin.id, "USER_CREATED", `Created user ${name} <${email}> (${role})`, { orgId: admin.orgId, entityType: "USER", entityId: user.id });
  revalidatePath("/settings/users");
  redirect("/settings/users?saved=1");
}

export async function toggleUserActiveAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const target = await prisma.user.findFirst({ where: { id, orgId: admin.orgId } });
  if (!target) throw new Error("User not found");
  if (target.id === admin.id) throw new Error("You cannot deactivate your own account");
  const updated = await prisma.user.update({ where: { id }, data: { active: !target.active } });
  await logActivity(null, admin.id, updated.active ? "USER_REACTIVATED" : "USER_DEACTIVATED", `${target.name} <${target.email}>`, { orgId: admin.orgId, entityType: "USER", entityId: target.id });
  revalidatePath("/settings/users");
}

export async function resetUserPasswordAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const password = String(formData.get("password") || "");
  const policyError = passwordPolicyMessage(password);
  if (policyError) redirect(`/settings/users?error=${encodeURIComponent(policyError)}`);
  const target = await prisma.user.findFirst({ where: { id, orgId: admin.orgId } });
  if (!target) throw new Error("User not found");
  await prisma.user.update({
    where: { id },
    data: { password: bcrypt.hashSync(password, 10), failedLogins: 0, lockedUntil: null },
  });
  await logActivity(null, admin.id, "USER_PASSWORD_RESET", `Reset password for ${target.name} <${target.email}>`, { orgId: admin.orgId, entityType: "USER", entityId: target.id });
  revalidatePath("/settings/users");
  redirect("/settings/users?saved=1");
}

export async function savePermissionsAction(formData: FormData) {
  const admin = await requireAdmin();
  const levels: PermissionLevel[] = ["NONE", "VIEW", "EDIT"];
  for (const role of ROLES) {
    if (role === "ADMIN") continue; // admins always have full access
    for (const mod of PERMISSION_MODULES) {
      const raw = String(formData.get(`perm_${role}_${mod}`) || "NONE") as PermissionLevel;
      const level = levels.includes(raw) ? raw : "NONE";
      await prisma.rolePermission.upsert({
        where: { orgId_role_module: { orgId: admin.orgId, role, module: mod } },
        create: { orgId: admin.orgId, role, module: mod, level },
        update: { level },
      });
    }
  }
  await logActivity(null, admin.id, "PERMISSIONS_UPDATED", "Role permission matrix updated", { orgId: admin.orgId, entityType: "ORGANIZATION", entityId: admin.orgId });
  revalidatePath("/settings/permissions");
  redirect("/settings/permissions?saved=1");
}
