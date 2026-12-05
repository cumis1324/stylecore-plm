import type { User } from "@prisma/client";

/**
 * Multi-tenancy helpers. Every tenant-owned ("root") entity carries an
 * orgId; child entities are scoped through their parent (e.g. BOM lines
 * through their style). Pages and actions must always resolve the current
 * user's organization through these helpers and include orgId in root
 * queries and creates — that is the single isolation boundary.
 */
export function orgIdOf(user: Pick<User, "orgId">): number {
  return user.orgId;
}

/** Spread into a Prisma `where` clause for root models. */
export function orgWhere(user: Pick<User, "orgId">) {
  return { orgId: user.orgId };
}

/** Find a root record by id *within the user's org* (null when cross-org). */
export function orgScopedId(user: Pick<User, "orgId">, id: number) {
  return { id, orgId: user.orgId };
}
