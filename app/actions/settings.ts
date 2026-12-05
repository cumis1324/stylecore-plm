"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { CURRENCIES, ROLES } from "@/lib/constants";
import { CURRENCY_COOKIE } from "@/lib/currency";

function requireAdmin(role: string) {
  if (role !== "ADMIN") throw new Error("Only Admin can change system settings");
}

/** Admin: save FX rates (units per 1 USD) for all non-USD currencies. */
export async function saveCurrencyRatesAction(formData: FormData) {
  const user = await requireUser();
  requireAdmin(user.role);
  await assertPermission(user, "SETTINGS", "EDIT");
  for (const c of CURRENCIES) {
    if (c.code === "USD") continue;
    const raw = parseFloat(String(formData.get(`rate_${c.code}`) || ""));
    if (!Number.isFinite(raw) || raw <= 0) continue;
    await prisma.currencyRate.upsert({
      where: { orgId_code: { orgId: user.orgId, code: c.code } },
      create: { orgId: user.orgId, code: c.code, name: c.name, rate: raw },
      update: { rate: raw },
    });
  }
  revalidatePath("/settings");
  revalidatePath("/");
}

/** Any signed-in user: pick the display currency for costing views (cookie). */
export async function setCurrencyAction(formData: FormData) {
  await requireUser();
  const code = String(formData.get("currency") || "USD");
  if (CURRENCIES.some((c) => c.code === code)) {
    const store = await cookies();
    store.set(CURRENCY_COOKIE, code, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  const back = String(formData.get("returnTo") || "/settings");
  revalidatePath(back);
}

/** Admin: save a workflow template's ordered steps. Steps arrive as text lines "Name | ROLE". */
export async function saveWorkflowTemplateAction(formData: FormData) {
  const user = await requireUser();
  requireAdmin(user.role);
  await assertPermission(user, "SETTINGS", "EDIT");
  const entityType = String(formData.get("entityType") || "");
  const raw = String(formData.get("stepsText") || "");
  const steps = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, roleRaw] = line.split("|").map((s) => s.trim());
      const role = (ROLES as readonly string[]).includes(roleRaw) ? roleRaw : "ADMIN";
      return { name: name || "Approval step", approverRole: role };
    });
  await prisma.workflowTemplate.upsert({
    where: { orgId_entityType: { orgId: user.orgId, entityType } },
    create: { orgId: user.orgId, entityType, steps: JSON.stringify(steps) },
    update: { steps: JSON.stringify(steps) },
  });
  revalidatePath("/settings");
}

/** Save the current user's dashboard widget visibility preferences. */
export async function saveDashboardPrefsAction(formData: FormData) {
  const user = await requireUser();
  const prefs = {
    kpi: formData.get("pref_kpi") === "on",
    lifecycle: formData.get("pref_lifecycle") === "on",
    milestones: formData.get("pref_milestones") === "on",
    recent: formData.get("pref_recent") === "on",
    activity: formData.get("pref_activity") === "on",
  };
  await prisma.userPreference.upsert({
    where: { userId: user.id },
    create: { userId: user.id, data: JSON.stringify(prefs) },
    update: { data: JSON.stringify(prefs) },
  });
  revalidatePath("/");
}
