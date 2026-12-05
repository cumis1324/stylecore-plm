"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { PLAN_ORDER, platformOrgSlug } from "@/lib/plans";
import { notifyUsers } from "@/lib/notify";

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN: admin only");
  return user;
}

/**
 * Manual billing: an org admin requests a plan upgrade; the request is
 * recorded for review by the StyleCore team. No payment is processed.
 */
export async function requestUpgradeAction(formData: FormData) {
  const admin = await requireAdmin();
  const requestedPlan = String(formData.get("requestedPlan") || "");
  const note = String(formData.get("note") || "").trim();
  const fail = (msg: string): never => redirect(`/settings/billing?error=${encodeURIComponent(msg)}`);
  if (!(PLAN_ORDER as readonly string[]).includes(requestedPlan)) fail("Choose a valid plan.");
  const org = await prisma.organization.findUnique({ where: { id: admin.orgId } });
  if (!org) fail("Organization not found.");
  if (org!.plan === requestedPlan) fail(`Your organization is already on the ${requestedPlan} plan.`);
  const pending = await prisma.upgradeRequest.findFirst({
    where: { orgId: admin.orgId, status: "PENDING" },
  });
  if (pending) fail("You already have a pending upgrade request. Our team will review it shortly.");
  const req = await prisma.upgradeRequest.create({
    data: { orgId: admin.orgId, requestedPlan, note, requestedById: admin.id },
  });
  await logActivity(null, admin.id, "UPGRADE_REQUESTED", `Requested plan upgrade ${org!.plan} → ${requestedPlan}${note ? `: ${note}` : ""}`, {
    orgId: admin.orgId, entityType: "UPGRADE_REQUEST", entityId: req.id,
  });
  revalidatePath("/settings/billing");
  redirect("/settings/billing?saved=1");
}

/** Platform review: approve (activates the plan) or reject a request. */
export async function decideUpgradeRequestAction(formData: FormData) {
  const admin = await requireAdmin();
  if (admin.org?.slug !== platformOrgSlug()) throw new Error("FORBIDDEN: platform review only");
  const id = Number(formData.get("id"));
  const decision = String(formData.get("decision") || "");
  const req = await prisma.upgradeRequest.findUnique({ where: { id }, include: { org: true } });
  if (!req || req.status !== "PENDING") redirect("/settings/billing");
  if (decision === "APPROVE") {
    await prisma.organization.update({ where: { id: req!.orgId }, data: { plan: req!.requestedPlan } });
    await prisma.upgradeRequest.update({ where: { id }, data: { status: "APPROVED", decidedAt: new Date() } });
    await logActivity(null, admin.id, "UPGRADE_APPROVED", `Plan for "${req!.org.name}" upgraded to ${req!.requestedPlan}`, {
      orgId: req!.orgId, entityType: "UPGRADE_REQUEST", entityId: id,
    });
    if (req!.requestedById) {
      await notifyUsers([req!.requestedById], {
        type: "UPGRADE_DECIDED",
        title: `Plan upgrade approved: ${req!.org.name} is now on ${req!.requestedPlan}`,
        body: `Your upgrade request for "${req!.org.name}" was approved. The ${req!.requestedPlan} plan is active now.`,
        link: "/settings/billing",
      });
    }
  } else if (decision === "REJECT") {
    await prisma.upgradeRequest.update({ where: { id }, data: { status: "REJECTED", decidedAt: new Date() } });
    await logActivity(null, admin.id, "UPGRADE_REJECTED", `Upgrade request from "${req!.org.name}" rejected`, {
      orgId: req!.orgId, entityType: "UPGRADE_REQUEST", entityId: id,
    });
    if (req!.requestedById) {
      await notifyUsers([req!.requestedById], {
        type: "UPGRADE_DECIDED",
        title: `Plan upgrade request not approved for ${req!.org.name}`,
        body: `Your request to move "${req!.org.name}" to the ${req!.requestedPlan} plan was not approved. Contact the StyleCore team if you have questions.`,
        link: "/settings/billing",
      });
    }
  }
  revalidatePath("/settings/billing");
  redirect("/settings/billing?saved=1");
}
