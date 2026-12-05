import type { Metadata } from "next";
import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { googleConfigured } from "@/lib/google";
import { inputCls, labelCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";
import LocaleSwitcher from "@/components/LocaleSwitcher";

export const metadata: Metadata = { title: "Sign in" };

const DEMO = [
  { role: "Admin", email: "admin@stylecore.demo", password: "admin123" },
  { role: "Merchandiser", email: "merch@stylecore.demo", password: "merch123" },
  { role: "Designer", email: "design@stylecore.demo", password: "design123" },
  { role: "Supplier", email: "supplier@stylecore.demo", password: "supplier123" },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const locale = await getLocale();
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500 text-2xl font-bold text-white">
            S
          </div>
          <h1 className="text-2xl font-semibold text-white">StyleCore PLM</h1>
          <p className="mt-1 text-sm text-slate-400">
            {t(locale, "auth.tagline")}
          </p>
          <div className="mt-3 flex justify-center"><LocaleSwitcher locale={locale} dark /></div>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-4 text-base font-semibold text-slate-900">{t(locale, "auth.signInTitle")}</h2>
          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
              {error}
            </div>
          )}
          <form action={loginAction} className="space-y-4">
            <label className="block">
              <span className={labelCls}>{t(locale, "auth.email")}</span>
              <input name="email" type="email" required defaultValue="admin@stylecore.demo" className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>{t(locale, "auth.password")}</span>
              <input name="password" type="password" required defaultValue="admin123" className={inputCls} />
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              {t(locale, "auth.signIn")}
            </button>
          </form>
          {googleConfigured() && (
            <>
              <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-slate-200" /> {t(locale, "auth.or")} <span className="h-px flex-1 bg-slate-200" />
              </div>
              <a
                href="/api/auth/google"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
                  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                  <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
                </svg>
                Continue with Google
              </a>
              <p className="mt-2 text-center text-xs text-slate-400">
                Works only if an account with your Google email already exists.
              </p>
            </>
          )}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">{t(locale, "auth.demoAccounts")}</p>
            <div className="space-y-1.5">
              {DEMO.map((d) => (
                <div key={d.email} className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-medium text-slate-800">{d.role}</span>
                  <span className="font-mono">{d.email}</span>
                  <span className="font-mono text-slate-400">{d.password}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-slate-400">
          New to StyleCore?{" "}
          <a href="/register" className="font-medium text-indigo-300 hover:text-indigo-200">
            Create your organization workspace
          </a>
        </p>
        <p className="mt-2 text-center text-sm text-slate-400">
          <Link href="/" className="hover:text-slate-200">← Back to home</Link>
          <span className="mx-2 text-slate-600">·</span>
          <Link href="/pricing" className="hover:text-slate-200">See pricing &amp; plans</Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          {t(locale, "pub.footerLine")}
        </p>
      </div>
    </div>
  );
}
