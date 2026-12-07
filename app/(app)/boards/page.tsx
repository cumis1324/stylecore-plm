import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createBoardAction, deleteBoardAction } from "@/app/actions/boards";
import { BRANDS, fmtDate, SEASONS } from "@/lib/constants";
import { Card, Field, PageHeader, PrimaryLink, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Visual Boards" };
export const dynamic = "force-dynamic";

export default async function BoardsPage() {
  const locale = await getLocale();
  const user = await requirePermission("BOARDS", "VIEW");
  const boards = await prisma.board.findMany({
    where: { orgId: user.orgId },
    orderBy: { createdAt: "desc" },
    include: { items: { include: { style: true } } },
  });

  return (
    <div>
      <PageHeader
        title={t(locale, "page.boards.title")}
        subtitle={t(locale, "page.boards.subtitle")}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Create a board</h2>
          <form action={createBoardAction} className="space-y-3">
            <Field label="Board name *">
              <input name="name" required placeholder="e.g. AW26 Range Review" className={inputCls} />
            </Field>
            <Field label="Season">
              <select name="season" className={inputCls}>
                <option value="">— Any —</option>
                {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Brand">
              <select name="brand" className={inputCls}>
                <option value="">— Any —</option>
                {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </Field>
            <button type="submit" className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
              Create board
            </button>
          </form>
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-2">
          {boards.map((b) => (
            <Card key={b.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/boards/${b.id}`} className="text-base font-semibold text-slate-900 hover:text-indigo-600">
                    {b.name}
                  </Link>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {[b.season, b.brand].filter(Boolean).join(" · ") || "All seasons & brands"} · created {fmtDate(b.createdAt)}
                  </div>
                </div>
                <form action={deleteBoardAction}>
                  <input type="hidden" name="id" value={b.id} />
                  <button type="submit" className="text-xs font-medium text-rose-600 hover:underline">Delete</button>
                </form>
              </div>
              <div className="mt-3 flex -space-x-2">
                {b.items.slice(0, 8).map((i) => (
                  <span key={i.id} className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700 ring-2 ring-white" title={i.style.styleNumber}>
                    {i.style.styleNumber.slice(-2)}
                  </span>
                ))}
                {b.items.length > 8 && (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-500 ring-2 ring-white">
                    +{b.items.length - 8}
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-slate-500">{b.items.length} style(s) on board</span>
                <PrimaryLink href={`/boards/${b.id}`}>Open board →</PrimaryLink>
              </div>
            </Card>
          ))}
          {boards.length === 0 && (
            <Card className="p-8 text-center text-sm text-slate-500 sm:col-span-2">
              No boards yet. Create the first range board using the form on the left.
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
