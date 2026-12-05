import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./prisma";

/** Outbound webhooks (V6): signed event deliveries per organization. */

export { WEBHOOK_EVENTS, type WebhookEvent } from "./webhook-events";
import type { WebhookEvent } from "./webhook-events";

/** HMAC-SHA256 hex signature of the raw request body, keyed with the webhook secret. */
export function signWebhookPayload(secret: string, rawBody: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

/** Constant-time verification of a signature produced by signWebhookPayload. */
export function verifyWebhookSignature(secret: string, rawBody: string, signature: string): boolean {
  const expected = signWebhookPayload(secret, rawBody);
  const a = Buffer.from(signature || "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function webhookSubscribes(eventsField: string, event: string): boolean {
  return eventsField.split(",").map((s) => s.trim()).filter(Boolean).includes(event);
}

/**
 * Fire an event to every active webhook of the org subscribed to it.
 * Each delivery is POSTed as JSON with X-StyleCore-Event and
 * X-StyleCore-Signature headers (5s timeout) and logged as a
 * WebhookDelivery row. Never throws — webhook failures must not break
 * the action that produced the event.
 */
export async function fireWebhook(orgId: number, event: WebhookEvent | string, payload: Record<string, unknown>): Promise<void> {
  try {
    const hooks = await prisma.webhook.findMany({ where: { orgId, active: true } });
    const targets = hooks.filter((h) => webhookSubscribes(h.events, event));
    if (targets.length === 0) return;
    const body = JSON.stringify({ event, orgId, sentAt: new Date().toISOString(), data: payload });
    await Promise.all(
      targets.map(async (hook) => {
        let status: "SUCCESS" | "FAILED" = "FAILED";
        let responseCode: number | null = null;
        let error = "";
        try {
          const res = await fetch(hook.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-StyleCore-Event": event,
              "X-StyleCore-Signature": signWebhookPayload(hook.secret, body),
            },
            body,
            signal: AbortSignal.timeout(5000),
          });
          responseCode = res.status;
          status = res.ok ? "SUCCESS" : "FAILED";
          if (!res.ok) error = `Receiver responded with HTTP ${res.status}`;
        } catch (e) {
          error = e instanceof Error ? e.message : String(e);
        }
        await prisma.webhookDelivery.create({
          data: {
            webhookId: hook.id,
            event,
            payload: JSON.parse(body) as object,
            status,
            responseCode,
            error,
          },
        }).catch(() => {});
      })
    );
  } catch {
    // webhooks are a side channel; never break the caller
  }
}
