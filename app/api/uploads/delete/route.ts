import { NextResponse } from "next/server";
import { unlink } from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "SUPPLIER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const form = await request.formData();
  const id = Number(form.get("id"));
  const returnTo = String(form.get("returnTo") || "/styles");
  const attachment = await prisma.attachment.findFirst({ where: { id, orgId: user.orgId } });
  if (attachment) {
    const filePath = path.join(process.cwd(), "public", attachment.url.replace(/^\//, ""));
    await unlink(filePath).catch(() => undefined);
    await prisma.attachment.delete({ where: { id: attachment.id } });
    if (attachment.entityType === "STYLE") {
      await logActivity(attachment.entityId, user.id, "ATTACHMENT_REMOVED", `Attachment removed: ${attachment.filename}`);
    }
  }
  return NextResponse.redirect(new URL(returnTo, request.url), 303);
}
