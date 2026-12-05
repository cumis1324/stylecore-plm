import type { Metadata } from "next";
import Link from "next/link";
import { registerAction } from "@/app/actions/auth";
import { inputCls, labelCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";
import LocaleSwitcher from "@/components/LocaleSwitcher";

export const metadata: Metadata = { title: "Create workspace" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const locale = await getLocale();
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500 text-2xl font-bold text-white">
            S
          </div>
          <h1 className="text-2xl font-semibold text-white">{t(locale, "auth.registerTitle")}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {t(locale, "auth.registerSub")}
          </p>
          <div className="mt-3 flex justify-center"><LocaleSwitcher locale={locale} dark /></div>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
              {error}
            </div>
          )}
          <form action={registerAction} className="space-y-4">
            <label className="block">
              <span className={labelCls}>{t(locale, "auth.orgName")}</span>
              <input name="orgName" required placeholder="e.g. PT Busana Nusantara" className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>{t(locale, "auth.fullName")}</span>
              <input name="name" required className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>{t(locale, "auth.workEmail")}</span>
              <input name="email" type="email" required className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>{t(locale, "auth.password")}</span>
              <input name="password" type="password" required className={inputCls} />
              <span className="mt-1 block text-xs text-slate-400">
                {t(locale, "auth.passwordHint")}
              </span>
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              {t(locale, "auth.createWorkspace")}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">
            {t(locale, "auth.haveAccount")}{" "}
            <Link href="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
              {t(locale, "auth.signIn")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
