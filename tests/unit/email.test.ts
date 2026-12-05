import { afterAll, beforeAll, describe, expect, it } from "vitest";
// The sink helper is a plain-JS module shared with the standalone scripts.
import { startSmtpSink } from "../smtp-sink.mjs";

interface Sink {
  port: number;
  messages: { from: string; to: string[]; subject: string; raw: string }[];
  close: () => Promise<void>;
}

let sink: Sink;
const savedEnv = { ...process.env };

beforeAll(async () => {
  sink = await startSmtpSink(0);
  process.env.SMTP_HOST = "127.0.0.1";
  process.env.SMTP_PORT = String(sink.port);
  process.env.SMTP_USER = "";
  process.env.SMTP_PASS = "";
  process.env.SMTP_FROM = "StyleCore PLM <no-reply@stylecore.local>";
});

afterAll(async () => {
  await sink.close();
  for (const k of ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM"]) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

describe("lib/email sendEmail via SMTP sink", () => {
  it("delivers a notification email with the expected recipient and subject", async () => {
    const { sendEmail, notificationEmailHtml } = await import("../../lib/email");
    const { html, text } = notificationEmailHtml({
      title: "Approval requested: SS26 Silk Dress",
      body: "STYLE — AN-1001",
      link: "/styles/1",
    });
    const result = await sendEmail({
      to: "approver@example.com",
      subject: "Approval requested: SS26 Silk Dress",
      html,
      text,
    });
    expect(result.sent).toBe(true);
    await new Promise((r) => setTimeout(r, 150));
    expect(sink.messages.length).toBe(1);
    expect(sink.messages[0].to).toContain("approver@example.com");
    expect(sink.messages[0].subject).toBe("Approval requested: SS26 Silk Dress");
    expect(sink.messages[0].raw).toContain("StyleCore PLM");
  });

  it("skips silently when SMTP_HOST is not configured", async () => {
    delete process.env.SMTP_HOST;
    try {
      const { sendEmail } = await import("../../lib/email");
      const result = await sendEmail({ to: "a@b.c", subject: "x", html: "<p>x</p>" });
      expect(result).toEqual({ sent: false, skipped: true });
    } finally {
      process.env.SMTP_HOST = "127.0.0.1";
    }
  });
});
