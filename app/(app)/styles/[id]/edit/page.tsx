import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/permissions";
import { updateStyleAction, deleteStyleAction } from "@/app/actions/styles";
import StyleForm from "@/components/StyleForm";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Edit style" };
export const dynamic = "force-dynamic";

export default async function EditStylePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("STYLES", "EDIT");
  const { id } = await params;
  const style = await prisma.style.findFirst({ where: { id: Number(id), orgId: user.orgId } });
  if (!style) notFound();
  return (
    <div className="max-w-3xl">
      <PageHeader title={`Edit ${style.styleNumber}`} subtitle={style.name} />
      <Card className="p-6">
        <StyleForm action={updateStyleAction} style={style} submitLabel="Save changes" />
      </Card>
      <div className="mt-6 flex items-center justify-between">
        <Link href={`/styles/${style.id}`} className="text-sm text-slate-500 hover:text-slate-800">← Back to style</Link>
        <form action={deleteStyleAction}>
          <input type="hidden" name="id" value={style.id} />
          <button type="submit" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100">
            Delete style
          </button>
        </form>
      </div>
    </div>
  );
}
