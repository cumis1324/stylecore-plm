import { cache } from "react";
import { prisma } from "./prisma";
import { notificationEmailHtml, sendEmail } from "./email";
import { overdueCheckThrottle } from "./throttle";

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
    // V6: mirror the notification to email (fire-and-forget; skipped when
    // SMTP is not configured, and failures never break the main flow).
    void emailUsers(ids, input).catch(() => {});
  } catch {
    // notifications must never break the main flow
  }
}

/** Best-effort email copy of a notification for each target user that has an email address. */
async function emailUsers(userIds: number[], input: NotifyInput): Promise<void> {
  const users = await prisma.user.findMany({
    where: { id: { in: userIds }, active: true },
    select: { email: true },
  });
  const { html, text } = notificationEmailHtml({ title: input.title, body: input.body, link: input.link });
  for (const u of users) {
    if (!u.email) continue;
    void sendEmail({ to: u.email, subject: input.title, html, text }).catch(() => {});
  }
}

/**
 * Notify users @mentioned in a comment (V6). One MENTION notification per
 * mentioned user, deduped per comment via dedupeKey so re-saves never
 * double-notify. Never throws (delegates to notifyUsers).
 */
export async function notifyMentions(
  userIds: number[],
  input: { commentId: number; styleLabel: string; authorName: string; excerpt: string; styleId: number }
): Promise<void> {
  for (const userId of [...new Set(userIds)]) {
    await notifyUsers([userId], {
      type: "MENTION",
      title: `${input.authorName} mentioned you in a comment`,
      body: `${input.styleLabel}: ${input.excerpt}`,
      link: `/styles/${input.styleId}`,
      dedupeKey: `mention-comment-${input.commentId}-${userId}`,
    });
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
 *
 * Performance guard (V-nav fix): this used to run its full query set on
 * EVERY layout/page render — and twice on routes whose page also calls it.
 * Now it is (a) wrapped in React cache() so layout + page calls within one
 * request collapse into a single run, and (b) throttled per organization
 * to at most one full scan per 15 minutes per server process. Behavior is
 * otherwise unchanged apart from timing: an overdue milestone surfaces on
 * a later scan instead of the very next render (scans are throttled
 * org-wide while delivery is per-user, so in a multi-user org a given
 * user may wait longer than one window — delayed, never dropped, because
 * dedupeKey is only written when that user's notification is created).
 */
export const ensureOverdueMilestoneNotifications = cache(async (userId: number): Promise<void> => {
  try {
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { orgId: true } });
    if (!me) return;
    const throttleKey = `org:${me.orgId}`;
    if (overdueCheckThrottle.isThrottled(throttleKey)) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const overdue = await prisma.milestone.findMany({
      where: { status: { not: "DONE" }, dueDate: { lt: today }, ...(me ? { style: { orgId: me.orgId } } : {}) },
      include: { style: true },
      orderBy: { dueDate: "asc" },
      take: 50,
    });
    if (overdue.length === 0) {
      overdueCheckThrottle.record(throttleKey);
      return;
    }
    const existing = await prisma.notification.findMany({
      where: { userId, type: "MILESTONE_OVERDUE" },
      select: { dedupeKey: true },
    });
    const seen = new Set(existing.map((n) => n.dedupeKey));
    const fresh = overdue.filter((m) => !seen.has(`overdue-milestone-${m.id}`));
    if (fresh.length === 0) {
      overdueCheckThrottle.record(throttleKey);
      return;
    }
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
    // Record the throttle window only after a scan that completed; a
    // throwing scan (caught below) must not consume the window.
    overdueCheckThrottle.record(throttleKey);
  } catch {
    // ignore
  }
});

export async function unreadCount(userId: number): Promise<number> {
  try {
    return await prisma.notification.count({ where: { userId, read: false } });
  } catch {
    return 0;
  }
}
