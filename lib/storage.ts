import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { del, get, put } from "@vercel/blob";

/**
 * Upload storage abstraction (dual-mode).
 *
 * - "blob" mode: active when BLOB_READ_WRITE_TOKEN is set (Vercel deployments
 *   with a connected Blob store). The store is PRIVATE: files are written with
 *   `put(..., { access: "private" })` under uploads/<entity>/<stored-name> and
 *   are never world-readable. The Attachment record stores the app-local path
 *   (/uploads/<entity>/<stored-name>) in BOTH modes, and the
 *   app/uploads/[...path] route streams blob content back through the app —
 *   so attachments stay behind session/org authorization.
 * - "local" mode: default everywhere else (local dev, Docker/VPS). Files are
 *   written under public/uploads/<entity>/ and served by the same route
 *   handler from disk.
 *
 * Serverless filesystems are read-only/ephemeral, which is why local-disk
 * writes failed with HTTP 500 on Vercel — hence the split.
 */
export type StorageMode = "blob" | "local";

/** Pure: decide the storage mode from an env-like record. */
export function resolveStorageMode(env: Record<string, string | undefined>): StorageMode {
  const token = env.BLOB_READ_WRITE_TOKEN;
  return token && token.trim().length > 0 ? "blob" : "local";
}

export function storageMode(): StorageMode {
  return resolveStorageMode(process.env);
}

/** Pure: true when a stored url is an absolute http(s) URL (legacy/external). */
export function isRemoteUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** Pure: blob pathname for an entity dir + stored file name. */
export function blobPathname(entityDir: string, storedName: string): string {
  return `uploads/${entityDir}/${storedName}`;
}

/** Pure: app-local path persisted on the Attachment record in BOTH modes. */
export function localUrl(entityDir: string, storedName: string): string {
  return `/uploads/${entityDir}/${storedName}`;
}

/** Pure: blob pathname for a persisted local url ("/uploads/a/b" → "uploads/a/b"). */
export function pathnameFromUrl(url: string): string {
  return url.replace(/^\//, "");
}

/**
 * Store an uploaded file. Returns the value persisted as Attachment.url —
 * always the app-local /uploads/... path, regardless of backend, so rendering
 * code is identical in both modes.
 */
export async function storeUpload(params: {
  entityDir: string;
  storedName: string;
  buffer: Buffer;
  contentType: string;
}): Promise<string> {
  const { entityDir, storedName, buffer, contentType } = params;
  if (storageMode() === "blob") {
    await put(blobPathname(entityDir, storedName), buffer, {
      access: "private",
      contentType,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return localUrl(entityDir, storedName);
  }
  const dir = path.join(process.cwd(), "public", "uploads", entityDir);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, storedName), buffer);
  return localUrl(entityDir, storedName);
}

/**
 * Fetch a stored upload from the blob backend (blob mode only), for the
 * app/uploads/[...path] serving route. Returns null when not found.
 */
export async function fetchBlobUpload(
  pathname: string
): Promise<{ stream: ReadableStream<Uint8Array>; contentType: string | null } | null> {
  const result = await get(pathname, {
    access: "private",
    token: process.env.BLOB_READ_WRITE_TOKEN,
  });
  if (!result || !result.stream) return null;
  return { stream: result.stream, contentType: result.blob.contentType };
}

/** Delete a previously stored upload from whichever backend holds it. */
export async function deleteUpload(url: string): Promise<void> {
  if (isRemoteUrl(url)) {
    await del(url, { token: process.env.BLOB_READ_WRITE_TOKEN }).catch(() => undefined);
    return;
  }
  if (storageMode() === "blob") {
    await del(pathnameFromUrl(url), { token: process.env.BLOB_READ_WRITE_TOKEN }).catch(() => undefined);
    return;
  }
  const base = path.join(process.cwd(), "public", "uploads");
  const filePath = path.join(process.cwd(), "public", url.replace(/^\//, ""));
  if (!filePath.startsWith(base)) return;
  await unlink(filePath).catch(() => undefined);
}
