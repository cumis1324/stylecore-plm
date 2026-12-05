import { fmtDate } from "@/lib/constants";

export interface AttachmentRow {
  id: number;
  filename: string;
  url: string;
  mime: string;
  size: number;
  kind: string;
  createdAt: Date;
}

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Photo gallery + document list + upload form for an entity (STYLE or SAMPLE).
 * Upload/delete are plain multipart form POSTs to route handlers.
 */
export default function Attachments({
  attachments,
  entityType,
  entityId,
  returnTo,
  compact = false,
}: {
  attachments: AttachmentRow[];
  entityType: "STYLE" | "SAMPLE";
  entityId: number;
  returnTo: string;
  compact?: boolean;
}) {
  const photos = attachments.filter((a) => a.mime.startsWith("image/"));
  const docs = attachments.filter((a) => !a.mime.startsWith("image/"));

  return (
    <div>
      {photos.length > 0 && (
        <div className={`grid gap-3 ${compact ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`}>
          {photos.map((a) => (
            <figure key={a.id} className="group relative overflow-hidden rounded-lg ring-1 ring-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element -- user-uploaded file served from /uploads */}
              <img src={a.url} alt={a.filename} className={`w-full object-cover ${compact ? "h-16" : "h-36"}`} />
              <figcaption className="flex items-center justify-between gap-1 bg-white px-2 py-1 text-[11px] text-slate-500">
                <span className="truncate" title={a.filename}>{a.filename}</span>
                <form action="/api/uploads/delete" method="post">
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <button type="submit" className="font-medium text-rose-600 hover:underline">Delete</button>
                </form>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {docs.length > 0 && (
        <ul className="mt-2 divide-y divide-slate-100">
          {docs.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 py-1.5 text-sm">
              <a href={a.url} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline">
                {a.filename}
              </a>
              <span className="flex items-center gap-3 text-xs text-slate-400">
                {fmtSize(a.size)} · {fmtDate(a.createdAt)}
                <form action="/api/uploads/delete" method="post" className="inline">
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="returnTo" value={returnTo} />
                  <button type="submit" className="font-medium text-rose-600 hover:underline">Delete</button>
                </form>
              </span>
            </li>
          ))}
        </ul>
      )}
      {attachments.length === 0 && !compact && (
        <p className="text-sm text-slate-500">No photos or files yet — upload the first one below.</p>
      )}
      <form
        action="/api/uploads"
        method="post"
        encType="multipart/form-data"
        className={`flex flex-wrap items-center gap-2 ${compact ? "mt-2" : "mt-3"}`}
      >
        <input type="hidden" name="entityType" value={entityType} />
        <input type="hidden" name="entityId" value={entityId} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <input
          name="file"
          type="file"
          required
          accept="image/*,.pdf,.csv,.txt,.doc,.docx,.xls,.xlsx"
          className="text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-slate-900 file:px-2.5 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-slate-700"
        />
        <button type="submit" className="rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500">
          Upload
        </button>
        <span className="text-[11px] text-slate-400">Images, PDF, CSV, Office docs · max 5 MB</span>
      </form>
    </div>
  );
}
