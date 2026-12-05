/**
 * Tiny SMTP capture sink for tests (V6 email verification).
 *
 * Library use:
 *   import { startSmtpSink } from "./smtp-sink.mjs";
 *   const sink = await startSmtpSink(); // { port, messages, close() }
 *   // messages: [{ from, to: string[], subject, raw }]
 *
 * Standalone use (writes captured messages as JSON lines):
 *   SMTP_SINK_PORT=2525 SMTP_SINK_FILE=/tmp/captured.jsonl node tests/smtp-sink.mjs
 */
import { appendFileSync } from "node:fs";
import { SMTPServer } from "smtp-server";

export function startSmtpSink(port = 0) {
  const messages = [];
  const server = new SMTPServer({
    authOptional: true,
    disabledCommands: ["STARTTLS"],
    onData(stream, session, callback) {
      const chunks = [];
      stream.on("data", (c) => chunks.push(c));
      stream.on("end", () => {
        const raw = Buffer.concat(chunks).toString("utf8");
        const subject = (raw.match(/^Subject:\s*(.*)$/im) || [])[1]?.trim() || "";
        const msg = {
          from: session.envelope.mailFrom?.address || "",
          to: (session.envelope.rcptTo || []).map((r) => r.address),
          subject,
          raw,
        };
        messages.push(msg);
        if (process.env.SMTP_SINK_FILE) {
          appendFileSync(process.env.SMTP_SINK_FILE, JSON.stringify(msg) + "\n");
        }
        callback();
      });
    },
  });
  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(port, "127.0.0.1", () => {
      resolve({
        port: server.server.address().port,
        messages,
        close: () => new Promise((res) => server.close(res)),
      });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sink = await startSmtpSink(Number(process.env.SMTP_SINK_PORT || 2525));
  console.log(`SMTP sink listening on 127.0.0.1:${sink.port}`);
}
