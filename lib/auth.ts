import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const COOKIE = "stylecore_session";
const SECRET = process.env.SESSION_SECRET || "stylecore-plm-local-dev-secret";

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export interface SessionData {
  uid: number;
  role: string;
  orgId: number;
  supplierId: number | null;
}

export function createSessionToken(user: { id: number; role: string; orgId: number; supplierId: number | null }): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: user.id, role: user.role, orgId: user.orgId, supplierId: user.supplierId ?? null, iat: Date.now() })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): SessionData | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data.uid !== "number") return null;
    // sessions expire after 7 days
    if (Date.now() - data.iat > 7 * 24 * 3600 * 1000) return null;
    return {
      uid: data.uid,
      role: String(data.role || ""),
      orgId: typeof data.orgId === "number" ? data.orgId : 0,
      supplierId: typeof data.supplierId === "number" ? data.supplierId : null,
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const store = await cookies();
  const session = verifySessionToken(store.get(COOKIE)?.value);
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    include: { supplier: true, org: true },
  });
  // Deactivated accounts lose access immediately, even with a live cookie.
  if (!user || !user.active) return null;
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

export const SESSION_COOKIE = COOKIE;
