import { bomTotal } from "./activity";
import { prisma } from "./prisma";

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
