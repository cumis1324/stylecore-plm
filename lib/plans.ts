import { prisma } from "./prisma";

/**
 * Subscription plans (V5). Manual billing model: organizations are on a
 * plan, limits are enforced server-side, and upgrades happen through an
 * UpgradeRequest reviewed by the StyleCore team — no online payments.
 * `null` limit = unlimited.
 */
export interface PlanDef {
  code: string;
  name: string;
  priceIdr: number; // per month
  priceUsd: number; // per month, approximate
  tagline: string;
  userLimit: number | null;
  styleLimit: number | null;
  features: string[];
}

export const PLANS: Record<string, PlanDef> = {
  STARTER: {
    code: "STARTER",
    name: "Starter",
    priceIdr: 499_000,
    priceUsd: 29,
    tagline: "For small teams getting product development out of spreadsheets.",
    userLimit: 3,
    styleLimit: 25,
    features: [
      "Up to 3 users",
      "Up to 25 styles",
      "Styles, BOM costing & tech packs",
      "Material library & samples",
      "Critical path calendar",
      "CSV import / export",
    ],
  },
  GROWTH: {
    code: "GROWTH",
    name: "Growth",
    priceIdr: 1_499_000,
    priceUsd: 89,
    tagline: "For growing brands running full seasons with multiple suppliers.",
    userLimit: 15,
    styleLimit: 200,
    features: [
      "Up to 15 users",
      "Up to 200 styles",
      "Everything in Starter",
      "RFQs, costing scenarios & approvals",
      "Quality & compliance, PO + WIP tracking",
      "Visual boards & line planning",
      "Vendor portal for suppliers",
      "REST API v1 access",
    ],
  },
  ENTERPRISE: {
    code: "ENTERPRISE",
    name: "Enterprise",
    priceIdr: 4_999_000,
    priceUsd: 299,
    tagline: "For manufacturers and multi-brand groups that need no ceilings.",
    userLimit: null,
    styleLimit: null,
    features: [
      "Unlimited users",
      "Unlimited styles",
      "Everything in Growth",
      "Sustainability scoring & Digital Product Passports",
      "Workflow templates & granular permissions",
      "Full audit log, backup & restore",
      "Priority support",
    ],
  },
};

export const PLAN_ORDER = ["STARTER", "GROWTH", "ENTERPRISE"] as const;

export function getPlanDef(plan: string | null | undefined): PlanDef {
  return PLANS[plan ?? "STARTER"] ?? PLANS.STARTER;
}

/** Pure limit check (unit-tested): true when adding one more would exceed. */
export function isOverLimit(used: number, limit: number | null): boolean {
  if (limit === null) return false;
  return used >= limit;
}

export function usagePct(used: number, limit: number | null): number {
  if (limit === null || limit === 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

export function formatIdr(n: number): string {
  return "Rp " + n.toLocaleString("id-ID");
}

export interface OrgUsage {
  users: number;
  styles: number;
}

export async function getOrgUsage(orgId: number): Promise<OrgUsage> {
  const [users, styles] = await Promise.all([
    prisma.user.count({ where: { orgId, active: true } }),
    prisma.style.count({ where: { orgId } }),
  ]);
  return { users, styles };
}

/** The platform operator organization (reviews upgrade requests). */
export function platformOrgSlug(): string {
  return process.env.API_ORG_SLUG || "stylecore-demo";
}

export function userLimitMessage(plan: PlanDef): string {
  return `Your ${plan.name} plan allows up to ${plan.userLimit} users. Remove a user or request a plan upgrade in Settings → Billing.`;
}

export function styleLimitMessage(plan: PlanDef): string {
  return `Your ${plan.name} plan allows up to ${plan.styleLimit} styles. Archive or delete styles, or request a plan upgrade in Settings → Billing.`;
}

/** Guard used by user-creation flows. Returns an upgrade message or null. */
export async function checkUserLimit(orgId: number): Promise<string | null> {
  const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { plan: true } });
  const plan = getPlanDef(org?.plan);
  if (plan.userLimit === null) return null;
  const used = await prisma.user.count({ where: { orgId, active: true } });
  return isOverLimit(used, plan.userLimit) ? userLimitMessage(plan) : null;
}

/** Guard used by style-creation flows (UI actions, duplicate, REST API). */
export async function checkStyleLimit(orgId: number): Promise<string | null> {
  const org = await prisma.organization.findUnique({ where: { id: orgId }, select: { plan: true } });
  const plan = getPlanDef(org?.plan);
  if (plan.styleLimit === null) return null;
  const used = await prisma.style.count({ where: { orgId } });
  return isOverLimit(used, plan.styleLimit) ? styleLimitMessage(plan) : null;
}
