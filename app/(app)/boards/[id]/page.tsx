import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { addStyleToBoardAction, removeStyleFromBoardAction } from "@/app/actions/boards";
import { STYLE_STATUSES } from "@/lib/constants";
import { bomTotal } from "@/lib/activity";
import BoardClient, { type BoardColumn } from "@/components/BoardClient";
import { Card, PageHeader, inputCls } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { statusLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "Visual Board" };
  const board = await prisma.board.findFirst({ where: { id: Number(id), orgId: user.orgId } });
  return { title: board ? `Board — ${board.name}` : "Visual Board" };
}

export default async function BoardDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await getLocale();
  const user = await requirePermission("BOARDS", "VIEW");
  const { id } = await params;
  const boardId = Number(id);
  const board = await prisma.board.findFirst({
    where: { id: boardId, orgId: user.orgId },
    include: {
      items: {
        include: { style: { include: { bomLines: true } } },
        orderBy: { position: "asc" },
      },
    },
  });
  if (!board) notFound();

  const onBoardIds = new Set(board.items.map((i) => i.styleId));
  const [allStyles, attachments] = await Promise.all([
    prisma.style.findMany({ where: { archived: false, orgId: user.orgId }, orderBy: { styleNumber: "asc" } }),
    prisma.attachment.findMany({
      where: { entityType: "STYLE", entityId: { in: board.items.map((i) => i.styleId) }, mime: { startsWith: "image/" }, orgId: user.orgId },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const firstImage = new Map<number, string>();
  for (const a of attachments) if (!firstImage.has(a.entityId)) firstImage.set(a.entityId, a.url);

  const columns: BoardColumn[] = STYLE_STATUSES.map((status) => ({
    status,
    label: statusLabel(locale, status),
    cards: board.items
      .filter((i) => i.style.status === status)
      .sort((a, b) => a.position - b.position)
      .map((i) => ({
        styleId: i.style.id,
        styleNumber: i.style.styleNumber,
        name: i.style.name,
        brand: i.style.brand,
        season: i.style.season,
        unitCost: bomTotal(i.style.bomLines) + i.style.laborCost + i.style.overheadCost,
        targetPrice: i.style.targetPrice,
        imageUrl: firstImage.get(i.style.id) ?? null,
      })),
  }));

  // remount key: changes whenever server-side board state changes (after refresh)
  const version = board.items.map((i) => `${i.styleId}:${i.style.status}:${i.position}`).join("|");
  const available = allStyles.filter((s) => !onBoardIds.has(s.id));

  return (
    <div>
      <PageHeader
        title={board.name}
        subtitle={`${[board.season, board.brand].filter(Boolean).join(" · ") || "All seasons & brands"} · ${board.items.length} style(s) — drag cards between columns to change lifecycle stage.`}
        action={<Link href="/boards" className="text-sm font-medium text-slate-500 hover:text-slate-800">← All boards</Link>}
      />

      <BoardClient key={version} boardId={board.id} initialColumns={columns} />

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Add a style to this board</h2>
          {available.length > 0 ? (
            <form action={addStyleToBoardAction} className="flex items-end gap-2">
              <input type="hidden" name="boardId" value={board.id} />
              <select name="styleId" className={inputCls} required>
                {available.map((s) => (
                  <option key={s.id} value={s.id}>{s.styleNumber} — {s.name} ({s.season})</option>
                ))}
              </select>
              <button type="submit" className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
                + Add
              </button>
            </form>
          ) : (
            <p className="text-sm text-slate-500">Every style is already on this board.</p>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Styles on this board</h2>
          <ul className="divide-y divide-slate-100">
            {board.items.map((i) => (
              <li key={i.id} className="flex items-center justify-between py-1.5 text-sm">
                <span>
                  <span className="font-medium text-slate-800">{i.style.styleNumber}</span>{" "}
                  <span className="text-slate-500">{i.style.name}</span>
                </span>
                <form action={removeStyleFromBoardAction}>
                  <input type="hidden" name="boardId" value={board.id} />
                  <input type="hidden" name="styleId" value={i.styleId} />
                  <button type="submit" className="text-xs font-medium text-rose-600 hover:underline">Remove</button>
                </form>
              </li>
            ))}
            {board.items.length === 0 && <li className="py-2 text-sm text-slate-500">Board is empty.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
