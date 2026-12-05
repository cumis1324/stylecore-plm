import type { Metadata } from "next";
import Link from "next/link";
import { createStyleAction } from "@/app/actions/styles";
import StyleForm from "@/components/StyleForm";
import { Card, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "New style" };

export default async function NewStylePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const locale = await getLocale();
  await requirePermission("STYLES", "EDIT");
  const { error } = await searchParams;
  return (
    <div className="max-w-3xl">
      <PageHeader title={t(locale, "page.newStyle.title")} subtitle={t(locale, "page.newStyle.subtitle")} />
      {error && (
        <div className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
          {error}{" "}
          <Link href="/settings/billing" className="font-medium underline">View plan &amp; billing</Link>
        </div>
      )}
      <Card className="p-6">
        <StyleForm action={createStyleAction} submitLabel="Create style" />
      </Card>
      <Link href="/styles" className="mt-4 inline-block text-sm text-slate-500 hover:text-slate-800">← Back to styles</Link>
    </div>
  );
}
