import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { exportOrgData } from "@/lib/backup";
import { logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

/** Admin-only: download a full JSON backup of the current organization. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "admin only" }, { status: 403 });
  const payload = await exportOrgData(user.orgId);
  await logActivity(null, user.id, "BACKUP_EXPORTED", `Organization backup exported (${payload.org.name})`, {
    orgId: user.orgId,
    entityType: "ORGANIZATION",
    entityId: user.orgId,
  });
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="stylecore-backup-${payload.org.slug}-${date}.json"`,
    },
  });
}
