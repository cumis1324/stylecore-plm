import { prisma } from "./prisma";

export interface OnboardingStep {
  key: string;
  label: string;
  hint: string;
  href: string;
  done: boolean;
}

export interface OnboardingState {
  steps: OnboardingStep[];
  doneCount: number;
  total: number;
  pct: number;
  complete: boolean;
}

/**
 * Guided onboarding checklist with real completion detection — every step
 * is derived from actual organization data, never from a stored flag
 * (except dismissal, which lives on the Organization row).
 */
export async function getOnboardingState(orgId: number): Promise<OnboardingState> {
  const [org, suppliers, materials, styles, samples, users] = await Promise.all([
    prisma.organization.findUnique({ where: { id: orgId } }),
    prisma.supplier.count({ where: { orgId } }),
    prisma.material.count({ where: { orgId } }),
    prisma.style.count({ where: { orgId } }),
    prisma.sample.count({ where: { style: { orgId } } }),
    prisma.user.count({ where: { orgId, active: true } }),
  ]);

  const profileDone = Boolean(org && org.industry.trim() !== "" && org.country.trim() !== "");
  const steps: OnboardingStep[] = [
    {
      key: "profile",
      label: "Complete your organization profile",
      hint: "Add your industry and country so StyleCore is set up for your business.",
      href: "/settings/organization",
      done: profileDone,
    },
    {
      key: "supplier",
      label: "Add your first supplier",
      hint: "Suppliers power costing, samples, RFQs and purchase orders.",
      href: "/suppliers",
      done: suppliers > 0,
    },
    {
      key: "material",
      label: "Add your first material",
      hint: "Build the material library your BOMs will draw from.",
      href: "/materials",
      done: materials > 0,
    },
    {
      key: "style",
      label: "Create your first style",
      hint: "A style is the heart of PLM — BOM, tech pack, samples and milestones hang off it.",
      href: "/styles/new",
      done: styles > 0,
    },
    {
      key: "sample",
      label: "Request your first sample",
      hint: "Track proto, fit and PP samples with your suppliers.",
      href: "/samples",
      done: samples > 0,
    },
    {
      key: "team",
      label: "Invite a teammate",
      hint: "PLM is a team sport — add merchandisers, designers or supplier users.",
      href: "/settings/users",
      done: users > 1,
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  return {
    steps,
    doneCount,
    total: steps.length,
    pct: Math.round((doneCount / steps.length) * 100),
    complete: doneCount === steps.length,
  };
}
