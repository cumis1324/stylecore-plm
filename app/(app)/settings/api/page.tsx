import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { deleteWebhookAction, revokeApiKeyAction, toggleWebhookAction } from "@/app/actions/apikeys";
import { CreateApiKeyForm, CreateWebhookForm } from "@/components/ApiAdmin";
import { Badge, Card, PageHeader } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "API keys & webhooks" };
export const dynamic = "force-dynamic";

function fmt(d: Date | null): string {
  return d ? d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
}

export default async function ApiSettingsPage() {
  const locale = await getLocale();
  const user = await requirePermission("SETTINGS", "VIEW");
  if (user.role !== "ADMIN") redirect("/settings");

  const [keys, hooks, deliveries] = await Promise.all([
    prisma.apiKey.findMany({ where: { orgId: user.orgId }, orderBy: { createdAt: "desc" }, include: { createdBy: { select: { name: true } } } }),
    prisma.webhook.findMany({ where: { orgId: user.orgId }, orderBy: { createdAt: "desc" } }),
    prisma.webhookDelivery.findMany({
      where: { webhook: { orgId: user.orgId } },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { webhook: { select: { url: true } } },
    }),
  ]);

  return (
    <div>
      <PageHeader
        title={t(locale, "page.api.title")}
        subtitle="Per-organization credentials for the REST API v1 and outbound event webhooks for this workspace."
      />
      <p className="mb-6 text-sm text-slate-500">
        Full endpoint reference:{" "}
        <Link href="/api-docs" className="font-medium text-indigo-600 hover:text-indigo-500">API documentation</Link>{" "}
        (OpenAPI JSON at <span className="font-mono text-xs">/api/openapi.json</span>). Keys authenticate with the{" "}
        <span className="font-mono text-xs">x-api-key</span> header and are scoped to this organization only.
      </p>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="h-fit p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">API keys</h2>
          <p className="mb-4 text-xs text-slate-500">
            Create a key per integration. Only a hash is stored — a lost key cannot be recovered, revoke it and create a new one.
          </p>
          <CreateApiKeyForm />
          <div className="mt-5 space-y-2">
            {keys.length === 0 && <p className="text-sm text-slate-400">No API keys yet.</p>}
            {keys.map((k) => (
              <div key={k.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{k.name}</p>
                  <p className="font-mono text-xs text-slate-400">
                    {k.keyPrefix}… · created {fmt(k.createdAt)}{k.createdBy ? ` by ${k.createdBy.name}` : ""} · last used {fmt(k.lastUsedAt)}
                  </p>
                </div>
                {k.revokedAt ? (
                  <Badge tone="red">Revoked</Badge>
                ) : (
                  <form action={revokeApiKeyAction}>
                    <input type="hidden" name="id" value={k.id} />
                    <button type="submit" className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50">
                      Revoke
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card className="h-fit p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Webhooks</h2>
          <p className="mb-4 text-xs text-slate-500">
            We POST a JSON body <span className="font-mono">{`{ event, orgId, sentAt, data }`}</span> to your URL with an{" "}
            <span className="font-mono">X-StyleCore-Signature</span> header (HMAC-SHA256 hex of the raw body).
          </p>
          <CreateWebhookForm />
          <div className="mt-5 space-y-2">
            {hooks.length === 0 && <p className="text-sm text-slate-400">No webhooks yet.</p>}
            {hooks.map((h) => (
              <div key={h.id} className="rounded-lg border border-slate-200 px-3 py-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 truncate font-mono text-xs text-slate-700">{h.url}</p>
                  {h.active ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Inactive</Badge>}
                </div>
                <p className="mt-1 font-mono text-xs text-slate-400">{h.events}</p>
                <div className="mt-2 flex gap-2">
                  <form action={toggleWebhookAction}>
                    <input type="hidden" name="id" value={h.id} />
                    <button type="submit" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
                      {h.active ? "Deactivate" : "Activate"}
                    </button>
                  </form>
                  <form action={deleteWebhookAction}>
                    <input type="hidden" name="id" value={h.id} />
                    <button type="submit" className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50">
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Recent webhook deliveries</h2>
        {deliveries.length === 0 ? (
          <p className="text-sm text-slate-400">No deliveries yet. Deliveries appear here after subscribed events occur.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                  <th className="py-2 pr-3">When</th>
                  <th className="py-2 pr-3">Event</th>
                  <th className="py-2 pr-3">Receiver</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Detail</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d.id} className="border-b border-slate-100">
                    <td className="whitespace-nowrap py-2 pr-3 text-slate-500">{fmt(d.createdAt)}</td>
                    <td className="py-2 pr-3 font-mono text-xs">{d.event}</td>
                    <td className="max-w-[220px] truncate py-2 pr-3 font-mono text-xs text-slate-500">{d.webhook.url}</td>
                    <td className="py-2 pr-3">
                      {d.status === "SUCCESS" ? <Badge tone="green">Success</Badge> : <Badge tone="red">Failed</Badge>}
                    </td>
                    <td className="py-2 text-xs text-slate-500">
                      {d.responseCode ? `HTTP ${d.responseCode}` : ""}{d.error ? ` · ${d.error}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
