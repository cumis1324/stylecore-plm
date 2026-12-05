/** Shared helpers for the public REST API v1 (header key auth). */

export function checkApiKey(request: Request): boolean {
  const expected = process.env.API_KEY || "";
  const provided = request.headers.get("x-api-key") || "";
  return expected.length > 0 && provided === expected;
}

export function pagination(url: URL): { limit: number; offset: number } {
  const limitRaw = parseInt(url.searchParams.get("limit") || "50", 10);
  const offsetRaw = parseInt(url.searchParams.get("offset") || "0", 10);
  return {
    limit: Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 200) : 50,
    offset: Number.isFinite(offsetRaw) ? Math.max(offsetRaw, 0) : 0,
  };
}

export function pageMeta(total: number, limit: number, offset: number) {
  return { total, limit, offset, hasMore: offset + limit < total };
}
