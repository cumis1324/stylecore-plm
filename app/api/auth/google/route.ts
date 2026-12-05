import { NextResponse } from "next/server";
import { createPurposeToken, GOOGLE_STATE_COOKIE } from "@/lib/auth";
import { buildGoogleAuthUrl, googleConfigured, googleRedirectUri, newOAuthState } from "@/lib/google";

export const dynamic = "force-dynamic";

/** Start the Google OIDC flow: set the signed state/nonce cookie, then redirect to Google. */
export async function GET(request: Request) {
  if (!googleConfigured()) return NextResponse.json({ error: "Google sign-in is not configured" }, { status: 404 });
  const { state, nonce } = newOAuthState();
  const redirectUri = googleRedirectUri(request.url);
  const res = NextResponse.redirect(buildGoogleAuthUrl({ state, nonce, redirectUri }));
  res.cookies.set(GOOGLE_STATE_COOKIE, createPurposeToken("google", { state, nonce }, 10 * 60 * 1000), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 10 * 60,
  });
  return res;
}
