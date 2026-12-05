import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import { getCurrentUser } from "./auth";

export const PERMISSION_MODULES = [
  "STYLES",
  "MATERIALS",
  "SAMPLES",
  "SUPPLIERS",
  "ORDERS",
  "QUALITY",
  "BOARDS",
  "REPORTS",
  "SETTINGS",
  "CHANGE_REQUESTS",
] as const;

export type PermissionModule = (typeof PERMISSION_MODULES)[number];
export type PermissionLevel = "NONE" | "VIEW" | "EDIT";

export const MODULE_LABELS: Record<PermissionModule, string> = {
  STYLES: "Styles",
  MATERIALS: "Materials",
  SAMPLES: "Samples",
  SUPPLIERS: "Suppliers",
  ORDERS: "Orders",
  QUALITY: "Quality",
  BOARDS: "Boards",
  REPORTS: "Reports",
  SETTINGS: "Settings",
  CHANGE_REQUESTS: "Change Requests",
};

const LEVEL_RANK: Record<PermissionLevel, number> = { NONE: 0, VIEW: 1, EDIT: 2 };

/** Default role × module matrix used when an organization has no stored rows. */
export const DEFAULT_PERMISSIONS: Record<string, Record<PermissionModule, PermissionLevel>> = {
  ADMIN: {
    STYLES: "EDIT", MATERIALS: "EDIT", SAMPLES: "EDIT", SUPPLIERS: "EDIT",
    ORDERS: "EDIT", QUALITY: "EDIT", BOARDS: "EDIT", REPORTS: "EDIT", SETTINGS: "EDIT",
    CHANGE_REQUESTS: "EDIT",
  },
  MERCHANDISER: {
    STYLES: "EDIT", MATERIALS: "EDIT", SAMPLES: "EDIT", SUPPLIERS: "EDIT",
    ORDERS: "EDIT", QUALITY: "EDIT", BOARDS: "EDIT", REPORTS: "VIEW", SETTINGS: "VIEW",
    CHANGE_REQUESTS: "EDIT",
  },
  DESIGNER: {
    STYLES: "EDIT", MATERIALS: "VIEW", SAMPLES: "EDIT", SUPPLIERS: "VIEW",
    ORDERS: "VIEW", QUALITY: "EDIT", BOARDS: "EDIT", REPORTS: "VIEW", SETTINGS: "VIEW",
    CHANGE_REQUESTS: "VIEW",
  },
  SUPPLIER: {
    STYLES: "NONE", MATERIALS: "NONE", SAMPLES: "NONE", SUPPLIERS: "NONE",
    ORDERS: "NONE", QUALITY: "NONE", BOARDS: "NONE", REPORTS: "NONE", SETTINGS: "NONE",
    CHANGE_REQUESTS: "NONE",
  },
};

export async function getPermissionLevel(
  orgId: number,
  role: string,
  module: PermissionModule
): Promise<PermissionLevel> {
  if (role === "ADMIN") return "EDIT";
  const row = await prisma.rolePermission.findUnique({
    where: { orgId_role_module: { orgId, role, module } },
  });
  if (row) return row.level as PermissionLevel;
  return DEFAULT_PERMISSIONS[role]?.[module] ?? "NONE";
}

export async function hasPermission(
  user: { orgId: number; role: string },
  module: PermissionModule,
  need: PermissionLevel
): Promise<boolean> {
  const level = await getPermissionLevel(user.orgId, user.role, module);
  return LEVEL_RANK[level] >= LEVEL_RANK[need];
}

/**
 * Page-level guard: resolves the current user and redirects to the
 * dashboard when the user's role lacks the required module level.
 * Supplier-role users are handled by the portal proxy on top of this.
 */
export async function requirePermission(module: PermissionModule, need: PermissionLevel) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "SUPPLIER") redirect("/portal");
  if (!(await hasPermission(user, module, need))) {
    redirect(`/?forbidden=${module.toLowerCase()}`);
  }
  return user;
}

/** Action-level guard: throws a FORBIDDEN error the UI surfaces. */
export async function assertPermission(
  user: { orgId: number; role: string },
  module: PermissionModule,
  need: PermissionLevel
) {
  if (!(await hasPermission(user, module, need))) {
    throw new Error(`FORBIDDEN: your role has no ${need} access to ${MODULE_LABELS[module]}`);
  }
}

/** Seed the default matrix for a (new) organization. Idempotent. */
export async function seedDefaultPermissions(orgId: number) {
  for (const [role, modules] of Object.entries(DEFAULT_PERMISSIONS)) {
    for (const [module, level] of Object.entries(modules)) {
      await prisma.rolePermission.upsert({
        where: { orgId_role_module: { orgId, role, module } },
        create: { orgId, role, module, level },
        update: {},
      });
    }
  }
}
