import Link from "next/link";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";
import LocaleSwitcher from "@/components/LocaleSwitcher";

/** Shared chrome for the public pages (landing, pricing, guide links). */
export async function PublicHeader() {
  const locale = await getLocale();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-lg font-bold text-white">S</span>
          <span className="text-[15px] font-semibold text-slate-900">
            StyleCore PLM
            <span className="block text-[11px] font-normal leading-tight text-slate-500">{t(locale, "pub.tagline")}</span>
          </span>
        </Link>
        <nav className="ml-auto flex items-center gap-1 text-sm font-medium text-slate-600">
          <LocaleSwitcher locale={locale} />
          <Link href="/pricing" className="rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-slate-900">{t(locale, "pub.pricing")}</Link>
          <Link href="/login" className="rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-slate-900">{t(locale, "pub.signIn")}</Link>
          <Link href="/register" className="ml-2 rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500">
            {t(locale, "pub.startFree")}
          </Link>
        </nav>
      </div>
    </header>
  );
}

export async function PublicFooter() {
  const locale = await getLocale();
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-400">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-10 md:grid-cols-3">
        <div>
          <div className="mb-2 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 font-bold text-white">S</span>
            <span className="font-semibold text-white">StyleCore PLM</span>
          </div>
          <p className="text-sm">{t(locale, "pub.footerText")}</p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">{t(locale, "pub.product")}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/pricing" className="hover:text-white">{t(locale, "pub.pricingPlans")}</Link></li>
            <li><Link href="/register" className="hover:text-white">{t(locale, "pub.createWorkspace")}</Link></li>
            <li><Link href="/login" className="hover:text-white">{t(locale, "pub.signIn")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">{t(locale, "pub.forTeams")}</h3>
          <ul className="space-y-2 text-sm">
            <li>{t(locale, "pub.team1")}</li>
            <li>{t(locale, "pub.team2")}</li>
            <li>{t(locale, "pub.team3")}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        {t(locale, "pub.footerLine")}
      </div>
    </footer>
  );
}
