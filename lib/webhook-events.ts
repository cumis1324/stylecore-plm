/** Webhook event names (V6). Kept dependency-free so client components can import it. */
export const WEBHOOK_EVENTS = [
  "style.created",
  "style.status_changed",
  "sample.status_changed",
  "po.created",
] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];
