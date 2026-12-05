import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { buildOpenApiSpec } from "@/lib/openapi";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "API documentation" };
export const dynamic = "force-dynamic";

const METHOD_TONES: Record<string, string> = { get: "blue", post: "green", put: "amber", patch: "amber", delete: "red" };

export default async function ApiDocsPage() {
  const user = await requireUser();
  if (user.role === "SUPPLIER") redirect("/portal");
  const spec = buildOpenApiSpec();

  const groups = new Map<string, { method: string; path: string; summary: string }[]>();
  for (const [path, ops] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(ops)) {
      const tag = op.tags[0] || "General";
      if (!groups.has(tag)) groups.set(tag, []);
      groups.get(tag)!.push({ method, path, summary: op.summary });
    }
  }

  return (
    <div>
      <PageHeader
        title="API documentation"
        subtitle="REST API v1 reference. The machine-readable OpenAPI 3 spec is served at /api/openapi.json."
      />
      <Card className="mb-6 p-5">
        <h2 className="mb-1 text-sm font-semibold text-slate-900">Authentication</h2>
        <p className="text-sm text-slate-500">
          Send your key on every request in the <span className="font-mono text-xs">x-api-key</span> header. Admins create
          per-organization keys under{" "}
          <Link href="/settings/api" className="font-medium text-indigo-600 hover:text-indigo-500">Settings → API keys &amp; webhooks</Link>;
          those keys only see their own organization&apos;s data. The legacy instance key from the API_KEY environment
          variable keeps working and serves the organization configured by API_ORG_SLUG.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100">
          curl -H &quot;x-api-key: sk_live_…&quot; https://your-host/api/v1/styles
        </pre>
      </Card>

      {[...groups.entries()].map(([tag, endpoints]) => (
        <Card key={tag} className="mb-6 p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">{tag}</h2>
          <div className="space-y-2">
            {endpoints.map((e) => (
              <div key={`${e.method}-${e.path}`} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
                <Badge tone={METHOD_TONES[e.method] || "slate"}>{e.method.toUpperCase()}</Badge>
                <span className="font-mono text-sm text-slate-800">{e.path}</span>
                <span className="text-sm text-slate-500">{e.summary}</span>
              </div>
            ))}
          </div>
        </Card>
      ))}

      <p className="text-sm text-slate-500">
        Webhooks: subscribe a receiver URL to events such as <span className="font-mono text-xs">style.created</span> under{" "}
        <Link href="/settings/api" className="font-medium text-indigo-600 hover:text-indigo-500">Settings → API keys &amp; webhooks</Link>.
        Deliveries are signed with HMAC-SHA256 in the <span className="font-mono text-xs">X-StyleCore-Signature</span> header.
      </p>
    </div>
  );
}
