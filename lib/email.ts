import nodemailer from "nodemailer";

/**
 * Transactional email via SMTP (V6). Configuration comes from the
 * environment: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM.
 * When SMTP_HOST is not set, sending is skipped silently — email is an
 * optional side channel and must never break the main flow.
 */

export interface EmailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

export function getEmailConfig(): EmailConfig | null {
  const host = process.env.SMTP_HOST || "";
  if (!host) return null;
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  return {
    host,
    port: Number.isFinite(port) ? port : 587,
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "StyleCore PLM <no-reply@stylecore.local>",
  };
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface SendEmailResult {
  sent: boolean;
  skipped?: boolean;
  messageId?: string;
  error?: string;
}

/** Send one email. Never throws — callers treat email as best-effort. */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const cfg = getEmailConfig();
  if (!cfg) return { sent: false, skipped: true };
  try {
    const transport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
    });
    const info = await transport.sendMail({
      from: cfg.from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
    return { sent: true, messageId: info.messageId };
  } catch (e) {
    return { sent: false, error: e instanceof Error ? e.message : String(e) };
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Simple branded HTML wrapper for notification emails. */
export function notificationEmailHtml(input: { title: string; body?: string; link?: string }): { html: string; text: string } {
  const base = (process.env.APP_BASE_URL || "").replace(/\/$/, "");
  const href = input.link ? (base ? `${base}${input.link}` : input.link) : "";
  const title = escapeHtml(input.title);
  const body = escapeHtml(input.body || "");
  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px;border:1px solid #e2e8f0">
    <div style="display:block;margin-bottom:16px">
      <span style="display:inline-block;width:36px;height:36px;line-height:36px;text-align:center;border-radius:9px;background:#6366f1;color:#ffffff;font-weight:bold;font-size:18px">S</span>
      <span style="margin-left:10px;font-size:16px;font-weight:600;color:#0f172a">StyleCore PLM</span>
    </div>
    <h1 style="font-size:17px;margin:0 0 8px;color:#0f172a">${title}</h1>
    ${body ? `<p style="font-size:14px;line-height:1.55;color:#475569;margin:0 0 16px">${body}</p>` : ""}
    ${href ? `<p style="margin:0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;padding:9px 16px;border-radius:8px">Open in StyleCore PLM</a></p>` : ""}
    <p style="margin:22px 0 0;font-size:12px;color:#94a3b8">You are receiving this because notifications are on for your StyleCore PLM account.</p>
  </div>
</body></html>`;
  const text = `${input.title}${input.body ? `\n\n${input.body}` : ""}${href ? `\n\nOpen: ${href}` : ""}\n\n— StyleCore PLM`;
  return { html, text };
}
