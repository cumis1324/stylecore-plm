"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { moveBoardStyleAction } from "@/app/actions/boards";
import { money } from "@/lib/constants";

export interface BoardCard {
  styleId: number;
  styleNumber: string;
  name: string;
  brand: string;
  season: string;
  unitCost: number;
  targetPrice: number;
  imageUrl: string | null;
}

export interface BoardColumn {
  status: string;
  label: string;
  cards: BoardCard[];
}

export default function BoardClient({ boardId, initialColumns }: { boardId: number; initialColumns: BoardColumn[] }) {
  const [columns, setColumns] = useState<BoardColumn[]>(initialColumns);
  const [dragId, setDragId] = useState<number | null>(null);
  const [overStatus, setOverStatus] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();

  function onDrop(targetStatus: string, beforeStyleId: number | null) {
    if (dragId === null) return;
    const sourceCol = columns.find((c) => c.cards.some((k) => k.styleId === dragId));
    const card = sourceCol?.cards.find((k) => k.styleId === dragId);
    if (!sourceCol || !card) return;

    // optimistic local move
    setColumns((prev) => {
      const next = prev.map((c) => ({ ...c, cards: c.cards.filter((k) => k.styleId !== dragId) }));
      const target = next.find((c) => c.status === targetStatus);
      if (target) {
        let idx = target.cards.length;
        if (beforeStyleId) {
          const i = target.cards.findIndex((k) => k.styleId === beforeStyleId);
          if (i >= 0) idx = i;
        }
        target.cards.splice(idx, 0, card);
      }
      return next;
    });
    setDragId(null);
    setOverStatus(null);

    startTransition(async () => {
      await moveBoardStyleAction(boardId, dragId, targetStatus, beforeStyleId);
      router.refresh();
    });
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {columns.map((col) => (
        <div
          key={col.status}
          className={`w-72 shrink-0 rounded-xl border p-3 transition-colors ${
            overStatus === col.status ? "border-indigo-400 bg-indigo-50/60" : "border-slate-200 bg-slate-50"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setOverStatus(col.status);
          }}
          onDragLeave={() => setOverStatus((s) => (s === col.status ? null : s))}
          onDrop={(e) => {
            e.preventDefault();
            onDrop(col.status, null);
          }}
        >
          <div className="mb-3 flex items-center justify-between px-1">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">{col.label}</h3>
            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200">{col.cards.length}</span>
          </div>
          <div className="space-y-2.5">
            {col.cards.map((card) => (
              <article
                key={card.styleId}
                draggable
                onDragStart={(e) => {
                  setDragId(card.styleId);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => setDragId(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDrop(col.status, card.styleId);
                }}
                className={`cursor-grab rounded-lg border border-slate-200 bg-white shadow-sm transition-opacity active:cursor-grabbing ${
                  dragId === card.styleId ? "opacity-40" : ""
                }`}
              >
                {card.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- user-uploaded file served from /uploads
                  <img src={card.imageUrl} alt={card.name} className="h-28 w-full rounded-t-lg object-cover" />
                ) : (
                  <div className="flex h-16 items-center justify-center rounded-t-lg bg-gradient-to-br from-slate-100 to-slate-200 text-lg font-bold text-slate-400">
                    {card.styleNumber}
                  </div>
                )}
                <div className="p-3">
                  <Link href={`/styles/${card.styleId}`} className="text-sm font-semibold text-slate-800 hover:text-indigo-600">
                    {card.styleNumber}
                  </Link>
                  <div className="truncate text-xs text-slate-500">{card.name}</div>
                  <div className="mt-1 text-[11px] text-slate-400">{card.brand} · {card.season}</div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Cost <span className="font-semibold text-slate-800">{money(card.unitCost)}</span></span>
                    <span className="text-slate-500">Target <span className="font-semibold text-slate-800">{money(card.targetPrice)}</span></span>
                  </div>
                </div>
              </article>
            ))}
            {col.cards.length === 0 && (
              <p className="rounded-lg border border-dashed border-slate-300 px-3 py-5 text-center text-xs text-slate-400">
                Drop styles here
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
