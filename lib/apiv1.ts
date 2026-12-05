import { createHash } from "crypto";
import { bomTotal } from "./activity";
import { prisma } from "./prisma";

/** SHA-256 hex of a plaintext API key — the only form ever stored. */
export function hashApiKey(plaintext: string): string {
  return createHash("sha256").update(plaintext).digest("hex");
}

export interface ApiAuthResult {
  org: NonNullable<Awaited<ReturnType<typeof getApiOrg>>>;
  via: "env" | "org-key";
  apiKeyId?: number;
}

/**
 * Authenticate a REST API v1 request (V6). Two credential kinds:
 *  1. The legacy instance key from env API_KEY (header `x-api-key`) —
 *     serves the org resolved by getApiOrg(), exactly as before.
 *  2. A per-organization ApiKey row (same header) — the org context comes
 *     from the key itself. lastUsedAt is refreshed at most every 5 minutes.
 * Returns null when the credential is missing, unknown or revoked.
 */
export async function authenticateApiRequest(request: Request): Promise<ApiAuthResult | null> {
  const provided = request.headers.get("x-api-key") || "";
  if (!provided) return null;
  const envKey = process.env.API_KEY || "";
  if (envKey && provided === envKey) {
    const org = await getApiOrg();
    return org ? { org, via: "env" } : null;
  }
  const key = await prisma.apiKey.findUnique({
    where: { keyHash: hashApiKey(provided) },
    include: { org: true },
  });
  if (!key || key.revokedAt) return null;
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
  if (!key.lastUsedAt || key.lastUsedAt < fiveMinAgo) {
    await prisma.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  }
  return { org: key.org, via: "org-key", apiKeyId: key.id };
}

/**
 * Resolve the single organization the instance-level REST API v1 serves.
 * The API key is not tenant-bound, so the org is chosen once per request
 * from configuration: the organization whose slug matches
 * `process.env.API_ORG_SLUG` when set (and found), otherwise the first
 * organization by id. Returns null when no organization exists yet.
 * All api/v1 queries must be scoped with this org's id.
 */
export async function getApiOrg() {
  const slug = process.env.API_ORG_SLUG;
  if (slug) {
    const org = await prisma.organization.findUnique({ where: { slug } });
    if (org) return org;
  }
  return prisma.organization.findFirst({ orderBy: { id: "asc" } });
}

/** JSON serializer for a style in REST API v1 responses. */
export function styleJson(s: {
  id: number; styleNumber: string; name: string; brand: string; season: string; category: string;
  status: string; description: string; targetPrice: number; laborCost: number; overheadCost: number;
  targetDate: Date | null; createdAt: Date; updatedAt: Date;
  bomLines?: { quantity: number; unitPrice: number; wastePct: number }[];
}) {
  return {
    id: s.id,
    styleNumber: s.styleNumber,
    name: s.name,
    brand: s.brand,
    season: s.season,
    category: s.category,
    status: s.status,
    description: s.description,
    targetPrice: s.targetPrice,
    laborCost: s.laborCost,
    overheadCost: s.overheadCost,
    unitCost: s.bomLines ? Number((bomTotal(s.bomLines) + s.laborCost + s.overheadCost).toFixed(2)) : undefined,
    targetDate: s.targetDate?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}
