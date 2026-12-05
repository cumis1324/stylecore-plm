import { NextResponse } from "next/server";
import {
  createPurposeToken, createSessionToken, verifyPurposeToken,
  GOOGLE_STATE_COOKIE, PENDING_2FA_COOKIE, SESSION_COOKIE,
} from "@/lib/auth";
import { exchangeGoogleCode, googleConfigured, googleRedirectUri } from "@/lib/google";
import { logActivity } from "@/lib/activity";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function loginRedirect(request: Request, error: string) {
  return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(error)}`, request.url));
}

/**
 * Google OIDC callback: exchange the code, match the identity to an
 * existing user by email (no auto-provisioning), then start a session —
 * or hand off to the 2FA pending flow when the user has TOTP enabled.
 */
export async function GET(request: Request) {
  if (!googleConfigured()) return NextResponse.json({ error: "Google sign-in is not configured" }, { status: 404 });
  const url = new URL(request.url);
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  if (url.searchParams.get("error")) return loginRedirect(request, "Google sign-in was cancelled or denied.");
  if (!code || !state) return loginRedirect(request, "Google sign-in failed. Please try again.");

  const cookieHeader = request.headers.get("cookie") || "";
  const stateCookie = cookieHeader.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${GOOGLE_STATE_COOKIE}=`))?.slice(GOOGLE_STATE_COOKIE.length + 1);
  const expected = verifyPurposeToken<{ state: string; nonce: string }>(
    stateCookie ? decodeURIComponent(stateCookie) : undefined,
    "google"
  );
  if (!expected || expected.state !== state) {
    return loginRedirect(request, "Google sign-in session expired or invalid. Please try again.");
  }

  let identity;
  try {
    identity = await exchangeGoogleCode(code, googleRedirectUri(request.url));
  } catch {
    return loginRedirect(request, "Google sign-in failed while verifying your identity. Please try again.");
  }
  if (!identity.emailVerified) {
    return loginRedirect(request, "Your Google email address is not verified, so it cannot be used to sign in.");
  }

  const user = await prisma.user.findUnique({ where: { email: identity.email } });
  if (!user || !user.active) {
    return loginRedirect(
      request,
      "No StyleCore PLM account exists for this Google email address. Ask your organization admin to create your account first, then sign in with Google."
    );
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return loginRedirect(request, "This account is temporarily locked after repeated failed sign-ins. Try again later.");
  }

  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };

  // Respect 2FA: Google sign-in goes through the same pending flow as passwords.
  if (user.totpEnabled && user.totpSecret) {
    const res = NextResponse.redirect(new URL("/login/verify", request.url));
    res.cookies.set(PENDING_2FA_COOKIE, createPurposeToken("2fa", { uid: user.id }, 10 * 60 * 1000), { ...cookieOpts, maxAge: 10 * 60 });
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    return res;
  }

  await logActivity(null, user.id, "LOGIN_GOOGLE", `${user.name} signed in with Google`, {
    orgId: user.orgId, entityType: "USER", entityId: user.id,
  });
  const res = NextResponse.redirect(new URL(user.role === "SUPPLIER" ? "/portal" : "/", request.url));
  res.cookies.set(SESSION_COOKIE, createSessionToken(user), { ...cookieOpts, maxAge: 7 * 24 * 3600 });
  res.cookies.delete(GOOGLE_STATE_COOKIE);
  return res;
}
