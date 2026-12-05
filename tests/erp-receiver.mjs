/**
 * Minimal ERP endpoint receiver for V7 verification: accepts POSTs,
 * appends each captured request (headers + body) as a JSON line to the
 * capture file, and responds 200 {"ok":true}.
 *
 * Usage: node tests/erp-receiver.mjs [port] [captureFile]
 */
import { createServer } from "node:http";
import { appendFileSync } from "node:fs";

const port = Number(process.argv[2] || 4577);
const captureFile = process.argv[3] || "/tmp/erp-capture.jsonl";

const server = createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const body = Buffer.concat(chunks).toString("utf8");
    appendFileSync(captureFile, JSON.stringify({
      method: req.method,
      url: req.url,
      event: req.headers["x-stylecore-event"] || null,
      apiKey: req.headers["x-api-key"] || null,
      signature: req.headers["x-stylecore-signature"] || null,
      body,
    }) + "\n");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  });
});

server.listen(port, () => console.log(`erp-receiver listening on ${port}, capturing to ${captureFile}`));
