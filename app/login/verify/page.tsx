import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyTwoFactorAction } from "@/app/actions/auth";
import { PENDING_2FA_COOKIE, verifyPurposeToken } from "@/lib/auth";
import { inputCls, labelCls } from "@/components/ui";

export const metadata: Metadata = { title: "Two-factor verification" };
export const dynamic = "force-dynamic";

export default async function VerifyTwoFactorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const store = await cookies();
  const pending = verifyPurposeToken<{ uid: number }>(store.get(PENDING_2FA_COOKIE)?.value, "2fa");
  if (!pending) redirect("/login");
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500 text-2xl font-bold text-white">
            S
          </div>
          <h1 className="text-2xl font-semibold text-white">StyleCore PLM</h1>
          <p className="mt-1 text-sm text-slate-400">Two-factor verification</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-2 text-base font-semibold text-slate-900">Enter your authenticator code</h2>
          <p className="mb-4 text-sm text-slate-500">
            Your password was accepted. Enter the current 6-digit code from your authenticator app to finish signing in.
          </p>
          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
              {error}
            </div>
          )}
          <form action={verifyTwoFactorAction} className="space-y-4">
            <label className="block">
              <span className={labelCls}>6-digit code</span>
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9 ]*"
                required
                autoFocus
                className={`${inputCls} text-center font-mono text-lg tracking-widest`}
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Verify and sign in
            </button>
          </form>
          <p className="mt-4 text-center text-xs text-slate-400">
            The pending sign-in expires after 10 minutes.{" "}
            <a href="/login" className="font-medium text-indigo-600 hover:text-indigo-500">Start over</a>
          </p>
        </div>
      </div>
    </div>
  );
}
