import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { requirePermission } from "@/lib/permissions";
import { saveCurrencyRatesAction, saveWorkflowTemplateAction, setCurrencyAction } from "@/app/actions/settings";
import { getDisplayCurrency, getRates } from "@/lib/currency";
import { parseTemplateSteps } from "@/lib/approvals";
import { APPROVAL_ENTITY_LABELS, CURRENCIES, ROLES } from "@/lib/constants";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const locale = await getLocale();
  const user = await requirePermission("SETTINGS", "VIEW");
  const isAdmin = user.role === "ADMIN";
  const [rates, displayCurrency, templates] = await Promise.all([
    getRates(user.orgId),
    getDisplayCurrency(),
    prisma.workflowTemplate.findMany({ where: { orgId: user.orgId } }),
  ]);
  const tplByType = new Map(templates.map((t) => [t.entityType, t]));

  return (
    <div>
      <PageHeader
        title={t(locale, "page.settings.title")}
        subtitle={t(locale, "page.settings.subtitle")}
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/settings/organization" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Organization</Link>
        <Link href="/settings/billing" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Plan &amp; billing</Link>
        {isAdmin && (
          <>
            <Link href="/settings/users" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Users</Link>
            <Link href="/settings/permissions" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Permissions</Link>
            <Link href="/settings/audit" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Audit log</Link>
            <Link href="/settings/backup" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Backup &amp; restore</Link>
            <Link href="/settings/api" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">API keys &amp; webhooks</Link>
            <Link href="/settings/integrations" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">ERP integration</Link>
          </>
        )}
        <Link href="/settings/password" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Change password</Link>
        <Link href="/settings/security" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Security (2FA)</Link>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="h-fit p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Display currency</h2>
          <p className="mb-4 text-xs text-slate-500">
            Costing summaries and scenario tables convert USD totals into your display currency using the FX rates below. Your choice is saved in a cookie.
          </p>
          <form action={setCurrencyAction} className="flex items-end gap-2">
            <input type="hidden" name="returnTo" value="/settings" />
            <div className="flex-1">
              <Field label="Currency">
                <select name="currency" defaultValue={displayCurrency} className={inputCls}>
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Apply</button>
          </form>

          <h3 className="mb-1 mt-8 text-sm font-semibold text-slate-900">FX rates (per 1 USD)</h3>
          <p className="mb-4 text-xs text-slate-500">
            Base currency is USD = 1. {isAdmin ? "Edit the rates and save." : "Only Admin users can change FX rates."}
          </p>
          <form action={saveCurrencyRatesAction} className="space-y-3">
            {CURRENCIES.filter((c) => c.code !== "USD").map((c) => (
              <div key={c.code} className="flex items-center gap-3">
                <span className="w-24 text-sm font-medium text-slate-700">{c.code}</span>
                <input
                  name={`rate_${c.code}`}
                  type="number"
                  step="any"
                  min="0"
                  defaultValue={rates[c.code]}
                  disabled={!isAdmin}
                  className={inputCls}
                />
                <span className="w-40 text-xs text-slate-400">{c.name} per $1</span>
              </div>
            ))}
            {isAdmin && (
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                Save FX rates
              </button>
            )}
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-1 text-sm font-semibold text-slate-900">Approval workflow templates</h2>
            <p className="text-xs text-slate-500">
              Templates define the ordered approval steps per entity type. When a new approval is requested, its steps are
              generated from the template — only the current step can be decided, by a user with that step&apos;s role
              (Admin can always decide). One step per line, format: <span className="font-mono">Step name | ROLE</span>.
            </p>
          </Card>
          {Object.entries(APPROVAL_ENTITY_LABELS).map(([entityType, label]) => {
            const tpl = tplByType.get(entityType);
            const steps = parseTemplateSteps(tpl?.steps);
            const text = steps.map((s) => `${s.name} | ${s.approverRole}`).join("\n");
            return (
              <Card key={entityType} className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">{label} approvals</h3>
                  <div className="flex gap-1.5">
                    {steps.map((s, i) => (
                      <Badge key={i} tone="violet">{i + 1}. {s.name} · {s.approverRole}</Badge>
                    ))}
                    {steps.length === 0 && <Badge tone="slate">No template — single-step</Badge>}
                  </div>
                </div>
                {isAdmin ? (
                  <form action={saveWorkflowTemplateAction} className="space-y-3">
                    <input type="hidden" name="entityType" value={entityType} />
                    <textarea name="stepsText" rows={Math.max(3, steps.length + 1)} defaultValue={text} className={inputCls} placeholder={"Design review | DESIGNER\nFinal sign-off | ADMIN"} />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Roles: {ROLES.join(", ")}</span>
                      <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
                        Save template
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs text-slate-400">Only Admin users can edit workflow templates.</p>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
