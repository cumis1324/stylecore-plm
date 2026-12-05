import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = new Set([
  "image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml",
  "application/pdf", "text/plain", "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-80) || "file";
}

/**
 * File upload endpoint (plain multipart form POST so it works from server
 * components without client JS). Stores under public/uploads/<entity>/ and
 * records an Attachment row.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "SUPPLIER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const form = await request.formData();
  const file = form.get("file");
  const entityType = String(form.get("entityType") || "STYLE").toUpperCase();
  const entityId = Number(form.get("entityId"));
  const returnTo = String(form.get("returnTo") || "/styles");
  const back = (qs: string) =>
    NextResponse.redirect(new URL(`${returnTo}${returnTo.includes("?") ? "&" : "?"}${qs}`, request.url), 303);

  if (!(file instanceof File) || file.size === 0) return back("uploadError=No+file+selected");
  if (!["STYLE", "SAMPLE", "ORG"].includes(entityType) || !Number.isFinite(entityId)) {
    return back("uploadError=Invalid+upload+target");
  }
  if (entityType === "ORG" && !(file.type || "").startsWith("image/")) {
    return back("uploadError=Organization+logo+must+be+an+image");
  }
  // Parent must belong to the user's org (Sample has no orgId; scope via its style).
  // ORG uploads are the tenant logo: own org only, Admin only.
  const parentOk =
    entityType === "STYLE"
      ? await prisma.style.findFirst({ where: { id: entityId, orgId: user.orgId }, select: { id: true } })
      : entityType === "ORG"
        ? entityId === user.orgId && user.role === "ADMIN"
          ? { id: entityId }
          : null
        : await prisma.sample.findFirst({ where: { id: entityId, style: { orgId: user.orgId } }, select: { id: true } });
  if (!parentOk) return back("uploadError=Upload+target+not+found");

  if (file.size > MAX_BYTES) return back("uploadError=File+too+large+(max+5+MB)");
  const mime = file.type || "application/octet-stream";
  if (!ALLOWED_MIME.has(mime)) return back(`uploadError=File+type+not+allowed+(${encodeURIComponent(mime)})`);

  const dirName = entityType.toLowerCase();
  const stored = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName(file.name)}`;
  const dir = path.join(process.cwd(), "public", "uploads", dirName);
  await mkdir(dir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, stored), buffer);

  const attachment = await prisma.attachment.create({
    data: {
      orgId: user.orgId,
      entityType,
      entityId,
      kind: mime.startsWith("image/") ? "PHOTO" : "DOCUMENT",
      filename: file.name,
      url: `/uploads/${dirName}/${stored}`,
      mime,
      size: file.size,
      uploadedById: user.id,
    },
  });

  if (entityType === "STYLE") {
    await logActivity(entityId, user.id, "ATTACHMENT_ADDED", `${attachment.kind === "PHOTO" ? "Photo" : "File"} uploaded: ${file.name}`);
  }
  if (entityType === "ORG") {
    await prisma.organization.update({ where: { id: user.orgId }, data: { logoUrl: attachment.url } });
    await logActivity(null, user.id, "ORG_LOGO_UPDATED", `Organization logo updated: ${file.name}`, {
      orgId: user.orgId, entityType: "ORGANIZATION", entityId: user.orgId,
    });
  }
  return back("uploaded=1");
}
