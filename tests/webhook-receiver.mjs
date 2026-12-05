/**
 * Tiny webhook receiver for tests (V6 webhook verification).
 *
 * Library use:
 *   import { startWebhookReceiver } from "./webhook-receiver.mjs";
 *   const rx = await startWebhookReceiver(); // { port, deliveries, close() }
 *   // deliveries: [{ method, url, headers, body }] — body is the raw string.
 *
 * Standalone use (records deliveries to a JSON file):
 *   WEBHOOK_RECEIVER_PORT=4100 WEBHOOK_RECEIVER_FILE=/tmp/deliveries.json node tests/webhook-receiver.mjs
 */
import { createServer } from "node:http";
import { writeFileSync } from "node:fs";

export function startWebhookReceiver(port = 0) {
  const deliveries = [];
  const server = createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const entry = {
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: Buffer.concat(chunks).toString("utf8"),
      };
      deliveries.push(entry);
      if (process.env.WEBHOOK_RECEIVER_FILE) {
        writeFileSync(process.env.WEBHOOK_RECEIVER_FILE, JSON.stringify(deliveries, null, 2));
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
    });
  });
  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(port, "127.0.0.1", () => {
      resolve({
        port: server.address().port,
        deliveries,
        close: () => new Promise((res) => server.close(res)),
      });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rx = await startWebhookReceiver(Number(process.env.WEBHOOK_RECEIVER_PORT || 4100));
  console.log(`Webhook receiver listening on 127.0.0.1:${rx.port}`);
}
