"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

const HEX = /^#(?:[0-9a-fA-F]{6})$/;

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN: admin only");
  return user;
}

/** Tenant branding + profile: name, industry, country, website, timezone, brand color. */
export async function updateOrganizationAction(formData: FormData) {
  const admin = await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const industry = String(formData.get("industry") || "").trim();
  const country = String(formData.get("country") || "").trim();
  const website = String(formData.get("website") || "").trim();
  const timezone = String(formData.get("timezone") || "Asia/Jakarta").trim() || "Asia/Jakarta";
  const brandColorRaw = String(formData.get("brandColor") || "").trim();
  const fail = (msg: string): never => redirect(`/settings/organization?error=${encodeURIComponent(msg)}`);
  if (!name) fail("Organization name is required.");
  if (brandColorRaw && !HEX.test(brandColorRaw)) fail("Brand color must be a hex value like #4f46e5.");
  await prisma.organization.update({
    where: { id: admin.orgId },
    data: { name, industry, country, website, timezone, brandColor: brandColorRaw },
  });
  await logActivity(null, admin.id, "ORG_UPDATED", `Organization profile updated (${name})`, {
    orgId: admin.orgId, entityType: "ORGANIZATION", entityId: admin.orgId,
  });
  revalidatePath("/", "layout");
  redirect("/settings/organization?saved=1");
}

/** Remove the organization logo (the uploaded file stays in storage, unlinked). */
export async function removeOrgLogoAction() {
  const admin = await requireAdmin();
  await prisma.organization.update({ where: { id: admin.orgId }, data: { logoUrl: null } });
  await logActivity(null, admin.id, "ORG_LOGO_REMOVED", "Organization logo removed", {
    orgId: admin.orgId, entityType: "ORGANIZATION", entityId: admin.orgId,
  });
  revalidatePath("/", "layout");
  redirect("/settings/organization?saved=1");
}
