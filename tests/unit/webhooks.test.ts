import { describe, expect, it } from "vitest";
import { signWebhookPayload, verifyWebhookSignature, webhookSubscribes } from "../../lib/webhooks";
import { hashApiKey } from "../../lib/apiv1";
import { currentTotp, newTotpSecret, totpAuthUri, verifyTotp } from "../../lib/totp";

describe("webhook HMAC signing", () => {
  const secret = "whsec_test_secret";
  const body = JSON.stringify({ event: "style.created", orgId: 1, data: { id: 42 } });

  it("signs and verifies a payload", () => {
    const sig = signWebhookPayload(secret, body);
    expect(sig).toMatch(/^[0-9a-f]{64}$/);
    expect(verifyWebhookSignature(secret, body, sig)).toBe(true);
  });

  it("rejects a tampered body, wrong secret and garbage signature", () => {
    const sig = signWebhookPayload(secret, body);
    expect(verifyWebhookSignature(secret, body.replace("42", "43"), sig)).toBe(false);
    expect(verifyWebhookSignature("whsec_other", body, sig)).toBe(false);
    expect(verifyWebhookSignature(secret, body, "deadbeef")).toBe(false);
    expect(verifyWebhookSignature(secret, body, "")).toBe(false);
  });

  it("matches comma-separated event subscriptions", () => {
    expect(webhookSubscribes("style.created,po.created", "style.created")).toBe(true);
    expect(webhookSubscribes(" style.created , po.created ", "po.created")).toBe(true);
    expect(webhookSubscribes("style.created", "po.created")).toBe(false);
    expect(webhookSubscribes("", "style.created")).toBe(false);
  });
});

describe("API key hashing", () => {
  it("is a stable sha256 hex digest that does not contain the plaintext", () => {
    const h = hashApiKey("sk_live_example");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).toBe(hashApiKey("sk_live_example"));
    expect(h).not.toContain("sk_live");
    expect(hashApiKey("sk_live_other")).not.toBe(h);
  });
});

describe("TOTP helpers", () => {
  it("verifies the current code and rejects wrong codes", () => {
    const secret = newTotpSecret();
    const code = currentTotp(secret);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotp(secret, code)).toBe(true);
    expect(verifyTotp(secret, code === "000000" ? "111111" : "000000")).toBe(false);
    expect(verifyTotp(secret, "12345")).toBe(false);
    expect(verifyTotp(secret, "abcdef")).toBe(false);
  });

  it("builds an otpauth URI with the StyleCore PLM issuer", () => {
    const uri = totpAuthUri(newTotpSecret(), "user@example.com");
    expect(uri.startsWith("otpauth://totp/")).toBe(true);
    expect(uri).toContain("issuer=StyleCore%20PLM");
  });
});
