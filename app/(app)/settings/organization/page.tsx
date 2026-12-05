import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { removeOrgLogoAction, updateOrganizationAction } from "@/app/actions/organization";
import { PLANS, getPlanDef } from "@/lib/plans";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Organization" };
export const dynamic = "force-dynamic";

const TIMEZONES = [
  "Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura", "Asia/Singapore", "Asia/Kuala_Lumpur",
  "Asia/Bangkok", "Asia/Ho_Chi_Minh", "Asia/Shanghai", "Asia/Hong_Kong", "Asia/Tokyo",
  "Asia/Kolkata", "Asia/Dhaka", "Asia/Dubai", "Europe/London", "Europe/Berlin",
  "America/New_York", "America/Chicago", "America/Los_Angeles", "Australia/Sydney", "UTC",
];

export default async function OrganizationSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string; uploaded?: string; uploadError?: string }>;
}) {
  const locale = await getLocale();
  const { error, saved, uploaded, uploadError } = await searchParams;
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const org = await prisma.organization.findUnique({ where: { id: user.orgId } });
  if (!org) return null;
  const plan = getPlanDef(org.plan);
  const brand = org.brandColor || "#4f46e5";

  return (
    <div>
      <PageHeader
        title={t(locale, "page.organization.title")}
        subtitle="Your workspace profile and branding — shown across the sidebar and your team's pages."
      />
      {error && <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</div>}
      {(saved || uploaded) && <div className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">Saved.</div>}
      {uploadError && <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{uploadError}</div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Profile</h2>
          <form action={updateOrganizationAction} className="space-y-4">
            <Field label="Organization name">
              <input name="name" required defaultValue={org.name} disabled={!isAdmin} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Industry">
                <input name="industry" defaultValue={org.industry} disabled={!isAdmin} placeholder="e.g. Fashion brand & garment development" className={inputCls} />
              </Field>
              <Field label="Country">
                <input name="country" defaultValue={org.country} disabled={!isAdmin} placeholder="e.g. Indonesia" className={inputCls} />
              </Field>
            </div>
            <Field label="Website">
              <input name="website" defaultValue={org.website} disabled={!isAdmin} placeholder="https://…" className={inputCls} />
            </Field>
            <Field label="Timezone">
              <select name="timezone" defaultValue={org.timezone} disabled={!isAdmin} className={inputCls}>
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
                {!TIMEZONES.includes(org.timezone) && <option value={org.timezone}>{org.timezone}</option>}
              </select>
            </Field>
            <Field label="Brand color (accent)">
              <div className="flex items-center gap-3">
                <input name="brandColor" type="color" defaultValue={brand} disabled={!isAdmin} className="h-10 w-14 cursor-pointer rounded border border-slate-300 bg-white p-1" />
                <span className="rounded bg-slate-50 px-2 py-1 font-mono text-xs text-slate-500 ring-1 ring-inset ring-slate-200">{org.brandColor || "#4f46e5 (default)"}</span>
                <span className="text-xs text-slate-400">Applied to the sidebar logo tile and organization accents.</span>
              </div>
            </Field>
            {isAdmin ? (
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                Save organization
              </button>
            ) : (
              <p className="text-xs text-slate-400">Only Admin users can change organization settings.</p>
            )}
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="h-fit p-5">
            <h2 className="mb-1 text-sm font-semibold text-slate-900">Logo</h2>
            <p className="mb-4 text-xs text-slate-500">Shown in the sidebar next to your organization name. PNG, JPG or SVG, max 5 MB.</p>
            <div className="mb-4 flex items-center gap-4">
              {org.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={org.logoUrl} alt={org.name} className="h-14 w-14 rounded-xl object-contain ring-1 ring-slate-200" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl text-2xl font-bold text-white" style={{ backgroundColor: brand }}>
                  {org.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="text-sm">
                <div className="font-medium text-slate-800">{org.name}</div>
                <div className="text-xs text-slate-400">Workspace slug: {org.slug} · Plan: {PLANS[org.plan]?.name ?? org.plan}</div>
              </div>
            </div>
            {isAdmin && (
              <div className="flex flex-wrap items-start gap-3">
                <form action="/api/uploads" method="post" encType="multipart/form-data" className="flex items-center gap-2">
                  <input type="hidden" name="entityType" value="ORG" />
                  <input type="hidden" name="entityId" value={org.id} />
                  <input type="hidden" name="returnTo" value="/settings/organization" />
                  <input type="file" name="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" required className="text-sm text-slate-600" />
                  <button type="submit" className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-700">
                    Upload logo
                  </button>
                </form>
                {org.logoUrl && (
                  <form action={removeOrgLogoAction}>
                    <button type="submit" className="rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
                      Remove logo
                    </button>
                  </form>
                )}
              </div>
            )}
          </Card>

          <Card className="h-fit p-5">
            <h2 className="mb-1 text-sm font-semibold text-slate-900">Preview</h2>
            <p className="mb-4 text-xs text-slate-500">How your branding appears in the app chrome.</p>
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3">
              {org.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={org.logoUrl} alt="" className="h-9 w-9 rounded-lg object-contain bg-white/10" />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-lg text-lg font-bold text-white" style={{ backgroundColor: brand }}>
                  {org.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="text-[15px] font-semibold leading-tight text-white">StyleCore PLM</div>
                <div className="text-[11px] font-medium leading-tight" style={{ color: brand === "#4f46e5" ? "#a5b4fc" : brand }}>
                  {org.name}
                </div>
              </div>
              <Badge tone="violet">{plan.name} plan</Badge>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
