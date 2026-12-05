import type { Metadata } from "next";
import Link from "next/link";
import { createStyleAction } from "@/app/actions/styles";
import StyleForm from "@/components/StyleForm";
import { Card, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "New style" };

export default async function NewStylePage() {
  await requirePermission("STYLES", "EDIT");
  return (
    <div className="max-w-3xl">
      <PageHeader title="New style" subtitle="Create a product in the line plan. A blank tech pack is created automatically." />
      <Card className="p-6">
        <StyleForm action={createStyleAction} submitLabel="Create style" />
      </Card>
      <Link href="/styles" className="mt-4 inline-block text-sm text-slate-500 hover:text-slate-800">← Back to styles</Link>
    </div>
  );
}
