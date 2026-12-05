/**
 * End-to-end verification for V6 per-org API keys + webhooks (not part of `npm test`).
 *
 * Prerequisites: the app is running (npm start) against the seeded dev DB.
 *   BASE_URL=http://localhost:3000 node tests/verify-webhooks.mjs
 *
 * What it does:
 *   1. Registers a webhook + a per-org API key directly in the seeded org (DB inserts).
 *   2. Creates a style through POST /api/v1/styles using the ORG key.
 *   3. Asserts the receiver got `style.created` with a valid HMAC signature.
 *   4. Asserts the org key reads styles (200), the legacy env API_KEY still
 *      works (200), a bogus key fails (401), and the org key fails after
 *      revocation (401). Cleans up everything it created.
 */
import { createHash, createHmac, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { startWebhookReceiver } from "./webhook-receiver.mjs";

// Load .env (DATABASE_URL, API_KEY) without printing any values.
for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const BASE = process.env.BASE_URL || "http://localhost:3000";
const prisma = new PrismaClient();
const fail = (msg) => { throw new Error(`FAIL: ${msg}`); };

const receiver = await startWebhookReceiver();
let styleId = null;
let keyId = null;
let hookId = null;
try {
  const org = await prisma.organization.findFirst({ orderBy: { id: "asc" } });
  if (!org) fail("no organization in DB — seed first");

  const plaintext = `sk_live_verify_${randomBytes(16).toString("hex")}`;
  const key = await prisma.apiKey.create({
    data: {
      orgId: org.id,
      name: "verify-webhooks script",
      keyHash: createHash("sha256").update(plaintext).digest("hex"),
      keyPrefix: plaintext.slice(0, 16),
    },
  });
  keyId = key.id;

  const secret = "whsec_verify_secret_for_tests";
  const hook = await prisma.webhook.create({
    data: {
      orgId: org.id,
      url: `http://127.0.0.1:${receiver.port}/hook`,
      events: "style.created",
      secret,
      active: true,
    },
  });
  hookId = hook.id;

  const styleNumber = `VERIFY-${Date.now().toString(36).toUpperCase()}`;
  const post = await fetch(`${BASE}/api/v1/styles`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": plaintext },
    body: JSON.stringify({ styleNumber, name: "Webhook verification style" }),
  });
  if (post.status !== 201) fail(`POST /api/v1/styles with org key → ${post.status} (expected 201)`);
  const created = await post.json();
  styleId = created.data.id;
  console.log(`org key POST /api/v1/styles → 201, style id ${styleId}`);

  // Webhook delivery is awaited by the route, but poll briefly anyway.
  let delivery = null;
  for (let i = 0; i < 20 && !delivery; i++) {
    delivery = receiver.deliveries.find((d) => d.headers["x-stylecore-event"] === "style.created");
    if (!delivery) await new Promise((r) => setTimeout(r, 250));
  }
  if (!delivery) fail("receiver got no style.created delivery");
  const expectedSig = createHmac("sha256", secret).update(delivery.body).digest("hex");
  if (delivery.headers["x-stylecore-signature"] !== expectedSig) fail("signature header does not match recomputed HMAC");
  const payload = JSON.parse(delivery.body);
  if (payload.event !== "style.created" || payload.data.styleNumber !== styleNumber) fail("payload mismatch");
  console.log("receiver got style.created with a VALID HMAC-SHA256 signature");

  const deliveryRows = await prisma.webhookDelivery.count({ where: { webhookId: hook.id, status: "SUCCESS" } });
  if (deliveryRows < 1) fail("no SUCCESS WebhookDelivery row logged");
  console.log(`WebhookDelivery rows logged as SUCCESS: ${deliveryRows}`);

  const getOrg = await fetch(`${BASE}/api/v1/styles`, { headers: { "x-api-key": plaintext } });
  if (getOrg.status !== 200) fail(`GET with org key → ${getOrg.status}`);
  console.log("org key GET /api/v1/styles → 200");

  const getEnv = await fetch(`${BASE}/api/v1/styles`, { headers: { "x-api-key": process.env.API_KEY || "" } });
  if (getEnv.status !== 200) fail(`GET with legacy env key → ${getEnv.status}`);
  console.log("legacy env API_KEY GET /api/v1/styles → 200 (backward compatible)");

  const getBogus = await fetch(`${BASE}/api/v1/styles`, { headers: { "x-api-key": "sk_live_bogus" } });
  if (getBogus.status !== 401) fail(`GET with bogus key → ${getBogus.status} (expected 401)`);
  console.log("bogus key → 401");

  await prisma.apiKey.update({ where: { id: key.id }, data: { revokedAt: new Date() } });
  const getRevoked = await fetch(`${BASE}/api/v1/styles`, { headers: { "x-api-key": plaintext } });
  if (getRevoked.status !== 401) fail(`GET with revoked key → ${getRevoked.status} (expected 401)`);
  console.log("revoked org key → 401");

  const keyRow = await prisma.apiKey.findUnique({ where: { id: key.id } });
  if (!keyRow.lastUsedAt) fail("lastUsedAt was not recorded");
  console.log("lastUsedAt recorded on the org key");

  console.log("PASS: per-org API keys + signed webhooks verified end to end");
} finally {
  if (styleId) {
    await prisma.techPack.deleteMany({ where: { styleId } });
    await prisma.style.deleteMany({ where: { id: styleId } });
  }
  if (hookId) await prisma.webhook.deleteMany({ where: { id: hookId } });
  if (keyId) await prisma.apiKey.deleteMany({ where: { id: keyId } });
  await receiver.close();
  await prisma.$disconnect();
}
