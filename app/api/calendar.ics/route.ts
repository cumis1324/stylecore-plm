import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildIcs } from "@/lib/ical";

export const dynamic = "force-dynamic";

/**
 * iCalendar export of the organization's critical path (V6):
 * one all-day VEVENT per milestone. Session-authenticated.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const org = await prisma.organization.findUnique({ where: { id: user.orgId }, select: { name: true, slug: true } });
  const milestones = await prisma.milestone.findMany({
    where: { style: { orgId: user.orgId } },
    include: { style: true },
    orderBy: { dueDate: "asc" },
  });
  const ics = buildIcs(
    milestones.map((m) => ({
      uid: `milestone-${m.id}@stylecore-plm`,
      summary: `${m.name} — ${m.style.styleNumber}`,
      date: m.dueDate,
      description: `${m.style.styleNumber} ${m.style.name} · ${m.style.season} · status ${m.status}`,
    })),
    { calendarName: `${org?.name ?? "StyleCore"} — Critical Path` }
  );
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="stylecore-critical-path-${org?.slug ?? "org"}.ics"`,
    },
  });
}
