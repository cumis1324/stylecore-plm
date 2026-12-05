import { randomBytes } from "crypto";

/**
 * Google sign-in (OIDC authorization-code flow, V6). Accounts are matched
 * by email against existing users only — no auto-provisioning.
 */

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleRedirectUri(requestUrl?: string): string {
  if (process.env.GOOGLE_REDIRECT_URI) return process.env.GOOGLE_REDIRECT_URI;
  if (requestUrl) {
    const u = new URL(requestUrl);
    return `${u.origin}/api/auth/google/callback`;
  }
  return "http://localhost:3000/api/auth/google/callback";
}

export function newOAuthState(): { state: string; nonce: string } {
  return { state: randomBytes(24).toString("base64url"), nonce: randomBytes(24).toString("base64url") };
}

export function buildGoogleAuthUrl(input: { state: string; nonce: string; redirectUri: string }): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: input.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: input.state,
    nonce: input.nonce,
    access_type: "online",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export interface GoogleIdentity {
  email: string;
  emailVerified: boolean;
  name: string;
  sub: string;
}

/** Exchange the authorization code and read the identity from userinfo. Throws on failure. */
export async function exchangeGoogleCode(code: string, redirectUri: string): Promise<GoogleIdentity> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) throw new Error(`Google token exchange failed (${tokenRes.status})`);
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) throw new Error("Google token exchange returned no access token");

  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!infoRes.ok) throw new Error(`Google userinfo failed (${infoRes.status})`);
  const info = (await infoRes.json()) as { email?: string; email_verified?: boolean; name?: string; sub?: string };
  if (!info.email) throw new Error("Google userinfo returned no email");
  return {
    email: info.email.toLowerCase(),
    emailVerified: info.email_verified === true,
    name: info.name || "",
    sub: info.sub || "",
  };
}
