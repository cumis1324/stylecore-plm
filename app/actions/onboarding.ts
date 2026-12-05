"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

/** Hide the onboarding card from the dashboard (progress stays visible on /onboarding). */
export async function dismissOnboardingAction() {
  const user = await requireUser();
  await prisma.organization.update({
    where: { id: user.orgId },
    data: { onboardingDismissed: true },
  });
  await logActivity(null, user.id, "ONBOARDING_DISMISSED", "Onboarding card dismissed from dashboard", {
    orgId: user.orgId, entityType: "ORGANIZATION", entityId: user.orgId,
  });
  revalidatePath("/");
  redirect("/");
}

/** Bring the onboarding card back to the dashboard. */
export async function restoreOnboardingAction() {
  const user = await requireUser();
  await prisma.organization.update({
    where: { id: user.orgId },
    data: { onboardingDismissed: false },
  });
  revalidatePath("/");
  revalidatePath("/onboarding");
  redirect("/onboarding");
}
