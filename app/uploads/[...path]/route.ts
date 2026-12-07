import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/auth";
import { blobPathname, fetchBlobUpload, storageMode } from "@/lib/storage";

export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

/**
 * Serves user uploads through the app (session required) in both storage
 * modes: local mode reads public/uploads/ from disk (a route handler is used
 * instead of static public serving because files uploaded while the
 * production server is already running are not picked up by the static
 * handler until restart); blob mode streams from the private Vercel Blob
 * store via lib/storage.
 */
export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { path: segments } = await params;
  if (segments.some((s) => s === ".." || s.includes("\\"))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (storageMode() === "blob") {
    const pathname = blobPathname(segments[0] ?? "", segments.slice(1).join("/"));
    const found = await fetchBlobUpload(pathname).catch(() => null);
    if (!found) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const ext = path.extname(pathname).toLowerCase();
    return new NextResponse(found.stream, {
      headers: {
        "Content-Type": found.contentType ?? MIME_BY_EXT[ext] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=3600",
      },
    });
  }
  const base = path.join(process.cwd(), "public", "uploads");
  const filePath = path.join(base, ...segments);
  if (!filePath.startsWith(base)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    return new NextResponse(data, {
      headers: {
        "Content-Type": MIME_BY_EXT[ext] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
