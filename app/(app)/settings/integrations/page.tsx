import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { fmtDate } from "@/lib/constants";
import { getErpConfig, maskApiKey } from "@/lib/erp";
import { pushErpPosAction, pushErpStylesAction, saveErpConfigAction, testErpConnectionAction } from "@/app/actions/integrations";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/ui";

export const metadata: Metadata = { title: "ERP integration" };
export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const user = await requirePermission("SETTINGS", "VIEW");
  if (user.role !== "ADMIN") redirect("/settings");
  const [config, logs] = await Promise.all([
    getErpConfig(user.orgId),
    prisma.syncLog.findMany({ where: { orgId: user.orgId }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <div>
      <PageHeader
        title="ERP integration"
        subtitle="Generic outbound connector: push styles and purchase orders as signed JSON to any HTTP endpoint (for example your ERP's inbound API or a middleware service)."
      />
      <p className="mb-6 text-sm text-slate-500">
        <Link href="/settings" className="hover:text-slate-800">← Settings</Link>
        <span className="mx-2 text-slate-300">·</span>
        This is a generic JSON connector — not a vendor-certified SAP, Oracle or Dynamics integration.
        Payloads are POSTed with an <span className="font-mono text-xs">X-Api-Key</span> header and an HMAC-SHA256{" "}
        <span className="font-mono text-xs">X-StyleCore-Signature</span> over the raw body, keyed with the API key below.
      </p>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="h-fit p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Endpoint configuration</h2>
          <p className="mb-4 text-xs text-slate-500">
            Stored per organization. The API key is never displayed in full
            {config?.apiKey ? <> — currently set ({maskApiKey(config.apiKey)}); leave the field blank to keep it.</> : "."}
          </p>
          <form action={saveErpConfigAction} className="space-y-3">
            <Field label="Connector name">
              <input name="name" defaultValue={config?.name ?? "Primary ERP"} className={inputCls} />
            </Field>
            <Field label="Base URL (receives POST pushes)">
              <input name="baseUrl" type="url" required defaultValue={config?.baseUrl ?? ""} placeholder="https://erp.example.com/api/stylecore/inbound" className={inputCls} />
            </Field>
            <Field label="API key">
              <input name="apiKey" type="password" autoComplete="off" placeholder={config?.apiKey ? maskApiKey(config.apiKey) : "Shared secret for X-Api-Key + signing"} className={inputCls} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="enabled" defaultChecked={config?.enabled ?? false} className="h-4 w-4 rounded border-slate-300 accent-indigo-600" />
              Enabled (pushes are blocked while disabled; connection tests still run)
            </label>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
              Save configuration
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Actions</h3>
            <div className="flex flex-wrap gap-2">
              <form action={testErpConnectionAction}>
                <button type="submit" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  Test connection
                </button>
              </form>
              <form action={pushErpStylesAction}>
                <button type="submit" className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                  Push styles
                </button>
              </form>
              <form action={pushErpPosAction}>
                <button type="submit" className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                  Push purchase orders
                </button>
              </form>
            </div>
            {!config && <p className="mt-2 text-xs text-amber-600">Save a configuration first — actions need an endpoint.</p>}
          </div>
        </Card>

        <Card className="h-fit">
          <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">Sync log</h2>
          {logs.length === 0 ? (
            <p className="px-5 py-4 text-sm text-slate-500">No sync attempts yet. Run a connection test or a push.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {logs.map((l) => (
                <li key={l.id} className="px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={l.status === "SUCCESS" ? "green" : "red"}>{l.status}</Badge>
                    <span className="text-sm font-medium text-slate-800">
                      {l.action === "TEST" ? "Connection test" : `Push · ${l.entity === "PURCHASE_ORDER" ? "Purchase orders" : l.entity === "STYLE" ? "Styles" : l.entity}`}
                    </span>
                    {l.responseCode != null && <Badge tone="slate">HTTP {l.responseCode}</Badge>}
                    <span className="ml-auto text-xs text-slate-400">{fmtDate(l.createdAt)}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {l.status === "SUCCESS" ? "SUCCESS" : "FAILED"} — {l.message}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
