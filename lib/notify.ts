import { prisma } from "./prisma";

export interface NotifyInput {
  type: string;
  title: string;
  body?: string;
  link?: string;
  dedupeKey?: string;
}

/** Create one notification row per target user (fan-out so read flags are per-user). Never throws. */
export async function notifyUsers(userIds: number[], input: NotifyInput): Promise<void> {
  try {
    const ids = [...new Set(userIds)].filter((n) => Number.isFinite(n) && n > 0);
    if (ids.length === 0) return;
    await prisma.notification.createMany({
      data: ids.map((userId) => ({
        userId,
        type: input.type,
        title: input.title,
        body: input.body ?? "",
        link: input.link ?? "",
        dedupeKey: input.dedupeKey ?? "",
      })),
    });
  } catch {
    // notifications must never break the main flow
  }
}

/** Notify every user holding one of the given roles within one organization (optionally excluding the actor). */
export async function notifyRoles(roles: string[], input: NotifyInput, excludeUserId?: number, orgId?: number): Promise<void> {
  try {
    const users = await prisma.user.findMany({
      where: { role: { in: roles }, ...(orgId ? { orgId } : {}) },
      select: { id: true },
    });
    await notifyUsers(users.map((u) => u.id).filter((id) => id !== excludeUserId), input);
  } catch {
    // ignore
  }
}

/**
 * Deterministic overdue-milestone check (no cron): when a user loads the app,
 * create one MILESTONE_OVERDUE notification per overdue milestone they have
 * not been notified about yet (dedupeKey guards against duplicates).
 */
export async function ensureOverdueMilestoneNotifications(userId: number): Promise<void> {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { orgId: true } });
    const overdue = await prisma.milestone.findMany({
      where: { status: { not: "DONE" }, dueDate: { lt: today }, ...(me ? { style: { orgId: me.orgId } } : {}) },
      include: { style: true },
      orderBy: { dueDate: "asc" },
      take: 50,
    });
    if (overdue.length === 0) return;
    const existing = await prisma.notification.findMany({
      where: { userId, type: "MILESTONE_OVERDUE" },
      select: { dedupeKey: true },
    });
    const seen = new Set(existing.map((n) => n.dedupeKey));
    const fresh = overdue.filter((m) => !seen.has(`overdue-milestone-${m.id}`));
    if (fresh.length === 0) return;
    await prisma.notification.createMany({
      data: fresh.map((m) => ({
        userId,
        type: "MILESTONE_OVERDUE",
        title: `Overdue milestone: ${m.name}`,
        body: `${m.style.styleNumber} — ${m.style.name} · was due ${m.dueDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}`,
        link: `/styles/${m.styleId}`,
        dedupeKey: `overdue-milestone-${m.id}`,
      })),
    });
  } catch {
    // ignore
  }
}

export async function unreadCount(userId: number): Promise<number> {
  try {
    return await prisma.notification.count({ where: { userId, read: false } });
  } catch {
    return 0;
  }
}
