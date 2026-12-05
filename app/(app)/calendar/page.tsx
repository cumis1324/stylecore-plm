import type { Metadata } from "next";
import Link from "next/link";
import type { Milestone, Style } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createMilestoneAction, updateMilestoneStatusAction, deleteMilestoneAction } from "@/app/actions/milestones";
import { fmtDate, isOverdue, MILESTONE_STATUSES } from "@/lib/constants";
import { Card, Field, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { requirePermission } from "@/lib/permissions";
import { t, statusLabel, type Locale } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Critical Path" };
export const dynamic = "force-dynamic";

const selectSm = "rounded-md border border-slate-300 px-2 py-1 text-xs";

type MilestoneWithStyle = Milestone & { style: Style };

function MilestoneRow({ m, locale }: { m: MilestoneWithStyle; locale: Locale }) {
  const isOd = isOverdue(m.dueDate, m.status);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
      <div>
        <div className="text-sm font-medium text-slate-800">{m.name}</div>
        <div className="text-xs text-slate-500">
          <Link href={`/styles/${m.styleId}`} className="text-indigo-600 hover:underline">{m.style.styleNumber}</Link>
          {" "}· {m.style.name} · {m.style.season}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`text-xs ${isOd ? "font-semibold text-rose-600" : "text-slate-500"}`}>
          {fmtDate(m.dueDate)}{isOd ? " · overdue" : ""}
        </span>
        <StatusBadge status={isOd ? "OVERDUE" : m.status} />
        <form action={updateMilestoneStatusAction} className="flex items-center gap-1.5">
          <input type="hidden" name="id" value={m.id} />
          <select name="status" defaultValue={m.status} className={selectSm}>
            {MILESTONE_STATUSES.map((st) => <option key={st} value={st}>{statusLabel(locale, st)}</option>)}
          </select>
          <button type="submit" className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200">Save</button>
        </form>
        <form action={deleteMilestoneAction}>
          <input type="hidden" name="id" value={m.id} />
          <button type="submit" className="text-xs text-rose-600 hover:underline">Delete</button>
        </form>
      </div>
    </div>
  );
}

function MilestoneSection({ title, items, empty, locale }: { title: string; items: MilestoneWithStyle[]; empty: string; locale: Locale }) {
  return (
    <Card className="mb-6">
      <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
        {title} ({items.length})
      </h2>
      <div className="divide-y divide-slate-100">
        {items.map((m) => <MilestoneRow key={m.id} m={m} locale={locale} />)}
        {items.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">{empty}</p>}
      </div>
    </Card>
  );
}

export default async function CalendarPage() {
  const locale = await getLocale();
  const user = await requirePermission("STYLES", "VIEW");
  const [milestones, styles] = await Promise.all([
    prisma.milestone.findMany({ where: { style: { orgId: user.orgId } }, include: { style: true }, orderBy: { dueDate: "asc" } }),
    prisma.style.findMany({ where: { orgId: user.orgId }, orderBy: { styleNumber: "asc" } }),
  ]);
  const overdue = milestones.filter((m) => isOverdue(m.dueDate, m.status));
  const upcoming = milestones.filter((m) => m.status !== "DONE" && !isOverdue(m.dueDate, m.status));
  const done = milestones.filter((m) => m.status === "DONE");

  return (
    <div>
      <PageHeader
        title={t(locale, "page.calendar.title")}
        subtitle={t(locale, "page.calendar.subtitle", { count: milestones.length, overdue: overdue.length, upcoming: upcoming.length, done: done.length })}
        action={
          <a
            href="/api/calendar.ics"
            className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            ↓ Export iCalendar (.ics)
          </a>
        }
      />

      <Card className="mb-6 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Add milestone</h2>
        <form action={createMilestoneAction} className="flex flex-wrap items-end gap-3">
          <div className="min-w-52">
            <Field label="Style">
              <select name="styleId" className={inputCls} required>
                {styles.map((s) => <option key={s.id} value={s.id}>{s.styleNumber} — {s.name}</option>)}
              </select>
            </Field>
          </div>
          <div className="min-w-52 flex-1">
            <Field label="Milestone name">
              <input name="name" required placeholder="e.g. Bulk fabric booking" className={inputCls} />
            </Field>
          </div>
          <Field label="Due date">
            <input name="dueDate" type="date" required className={inputCls} />
          </Field>
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
            + Add milestone
          </button>
        </form>
      </Card>

      <MilestoneSection locale={locale} title="Overdue" items={overdue} empty="No overdue milestones. The critical path is on track." />
      <MilestoneSection locale={locale} title="Upcoming" items={upcoming} empty="No upcoming milestones." />
      <MilestoneSection locale={locale} title="Completed" items={done} empty="No completed milestones yet." />
    </div>
  );
}
