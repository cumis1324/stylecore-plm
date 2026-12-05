/**
 * Standalone verification for the V6 email path (not part of `npm test`).
 *
 *   node tests/verify-email.mjs
 *
 * Starts the SMTP sink (tests/smtp-sink.mjs), points the SMTP_* env vars
 * at it — the exact variables lib/email.ts reads — and sends one message
 * through nodemailer configured the same way lib/email.ts configures it.
 * Asserts the sink captured the expected recipient + subject.
 * (The vitest suite tests/unit/email.test.ts exercises lib/email.ts
 * itself against the same sink.)
 */
import nodemailer from "nodemailer";
import { startSmtpSink } from "./smtp-sink.mjs";

const sink = await startSmtpSink();
process.env.SMTP_HOST = "127.0.0.1";
process.env.SMTP_PORT = String(sink.port);
process.env.SMTP_USER = "";
process.env.SMTP_PASS = "";
process.env.SMTP_FROM = "StyleCore PLM <no-reply@stylecore.local>";

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: undefined,
});
const info = await transport.sendMail({
  from: process.env.SMTP_FROM,
  to: "approver@example.com",
  subject: "Approval requested: SS26 Silk Dress",
  html: "<p>StyleCore PLM notification</p>",
  text: "StyleCore PLM notification",
});
await new Promise((r) => setTimeout(r, 200));
transport.close();
await sink.close();

const got = sink.messages[0];
console.log("messageId:", info.messageId);
console.log("captured:", JSON.stringify({ from: got?.from, to: got?.to, subject: got?.subject }));
if (!got) throw new Error("FAIL: sink captured nothing");
if (!got.to.includes("approver@example.com")) throw new Error("FAIL: wrong recipient");
if (got.subject !== "Approval requested: SS26 Silk Dress") throw new Error("FAIL: wrong subject");
console.log("PASS: email delivered to sink with expected recipient and subject");
process.exit(0);
