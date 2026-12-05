import type { Metadata } from "next";
import Image from "next/image";
import QRCode from "qrcode";
import { requireUser } from "@/lib/auth";
import { totpAuthUri } from "@/lib/totp";
import {
  confirmTotpEnrollmentAction, disableTotpAction, startTotpEnrollmentAction,
} from "@/app/actions/two-factor";
import { Badge, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Security & two-factor authentication" };
export const dynamic = "force-dynamic";

export default async function SecuritySettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const locale = await getLocale();
  const user = await requireUser();
  const { error, saved } = await searchParams;
  const enrolling = !user.totpEnabled && Boolean(user.totpSecret);
  const qrDataUrl = enrolling ? await QRCode.toDataURL(totpAuthUri(user.totpSecret!, user.email), { width: 220, margin: 1 }) : null;

  return (
    <div>
      <PageHeader
        title={t(locale, "page.security.title")}
        subtitle="Two-factor authentication (TOTP) for your own account. Available to every role."
      />
      <Card className="max-w-lg p-5">
        {error && (
          <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</div>
        )}
        {saved === "enabled" && (
          <div className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">
            Two-factor authentication is now on. You will be asked for a code at every sign-in.
          </div>
        )}
        {saved === "disabled" && (
          <div className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">
            Two-factor authentication is now off.
          </div>
        )}

        <div className="mb-4 flex items-center gap-2">
          <span className="text-sm font-medium text-slate-700">Status:</span>
          {user.totpEnabled ? <Badge tone="green">Enabled</Badge> : <Badge tone="slate">Not enabled</Badge>}
        </div>

        {!user.totpEnabled && !enrolling && (
          <>
            <p className="mb-4 text-sm text-slate-500">
              Add a second factor to your sign-in: after your password, you will enter a 6-digit code
              from an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, …).
            </p>
            <form action={startTotpEnrollmentAction}>
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                Enable 2FA
              </button>
            </form>
          </>
        )}

        {enrolling && qrDataUrl && (
          <div className="space-y-4">
            <p className="text-sm text-slate-500">
              1. Scan this QR code with your authenticator app. 2. Enter the current 6-digit code to confirm and switch 2FA on.
            </p>
            <div className="flex justify-center">
              <Image src={qrDataUrl} alt="TOTP enrollment QR code" width={220} height={220} unoptimized />
            </div>
            <p className="break-all text-center font-mono text-xs text-slate-400">
              Manual setup key: {user.totpSecret}
            </p>
            <form action={confirmTotpEnrollmentAction} className="space-y-3">
              <Field label="6-digit code from the app">
                <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" required className={`${inputCls} font-mono tracking-widest`} />
              </Field>
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
                Verify code &amp; enable 2FA
              </button>
            </form>
          </div>
        )}

        {user.totpEnabled && (
          <div className="space-y-4">
            <p className="text-sm text-slate-500">
              Two-factor authentication is active for {user.email}. To turn it off, enter a current code from your authenticator app.
            </p>
            <form action={disableTotpAction} className="space-y-3">
              <Field label="Current 6-digit code">
                <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" required className={`${inputCls} font-mono tracking-widest`} />
              </Field>
              <button type="submit" className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500">
                Disable 2FA
              </button>
            </form>
          </div>
        )}
      </Card>
    </div>
  );
}
