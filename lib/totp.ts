import { generateSecret, generateSync, generateURI, verifySync } from "otplib";

/** TOTP two-factor helpers (V6), built on otplib. Issuer shown in authenticator apps. */
export const TOTP_ISSUER = "StyleCore PLM";

export function newTotpSecret(): string {
  return generateSecret();
}

export function totpAuthUri(secret: string, accountEmail: string): string {
  return generateURI({ strategy: "totp", issuer: TOTP_ISSUER, label: accountEmail, secret });
}

/** Verify a 6-digit code against the secret, allowing one step of clock drift either way. */
export function verifyTotp(secret: string, code: string): boolean {
  const token = String(code || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(token)) return false;
  try {
    return verifySync({ strategy: "totp", secret, token, epochTolerance: 30 }).valid;
  } catch {
    return false;
  }
}

/** Current code for a secret — used by tests only. */
export function currentTotp(secret: string): string {
  return generateSync({ strategy: "totp", secret });
}
