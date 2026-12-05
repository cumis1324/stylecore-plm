import Link from "next/link";
import type { CSSProperties } from "react";
import { logoutAction } from "@/app/actions/auth";
import { t, type Locale } from "@/lib/i18n";
import LocaleSwitcher from "@/components/LocaleSwitcher";

const STAFF_NAV = [
  { href: "/", key: "nav.dashboard", icon: "▦" },
  { href: "/inbox", key: "nav.inbox", icon: "✉" },
  { href: "/styles", key: "nav.styles", icon: "✂" },
  { href: "/boards", key: "nav.boards", icon: "▤" },
  { href: "/materials", key: "nav.materials", icon: "▦" },
  { href: "/samples", key: "nav.samples", icon: "✎" },
  { href: "/rfqs", key: "nav.rfqs", icon: "◈" },
  { href: "/quality", key: "nav.quality", icon: "✓" },
  { href: "/orders", key: "nav.orders", icon: "▣" },
  { href: "/material-orders", key: "nav.materialOrders", icon: "▧" },
  { href: "/line-plan", key: "nav.linePlan", icon: "▥" },
  { href: "/change-requests", key: "nav.changeRequests", icon: "⇄" },
  { href: "/suppliers", key: "nav.suppliers", icon: "⚑" },
  { href: "/calendar", key: "nav.calendar", icon: "◷" },
  { href: "/reports", key: "nav.reports", icon: "▨" },
  { href: "/onboarding", key: "nav.onboarding", icon: "➤" },
  { href: "/guide", key: "nav.guide", icon: "?" },
  { href: "/settings", key: "nav.settings", icon: "⚙" },
];

const SUPPLIER_NAV = [
  { href: "/portal", key: "nav.portal", icon: "▦" },
];

interface SidebarOrg {
  name: string;
  logoUrl?: string | null;
  brandColor?: string | null;
}

export default function Sidebar({ user, unreadCount = 0, orgName, org, locale = "en" }: { user: { name: string; email: string; role: string; org?: SidebarOrg | null }; unreadCount?: number; orgName?: string; org?: SidebarOrg | null; locale?: Locale }) {
  const orgData = org ?? user.org ?? null;
  const orgLabel = orgName ?? orgData?.name;
  const brand = orgData?.brandColor ? orgData.brandColor : "#6366f1";
  const brandText = orgData?.brandColor ? orgData.brandColor : "#a5b4fc";
  const nav = user.role === "SUPPLIER" ? SUPPLIER_NAV : STAFF_NAV;
  return (
    <aside
      className="print:hidden fixed inset-y-0 left-0 z-20 flex w-60 flex-col bg-slate-900 text-slate-200"
      style={{ "--brand": brand, "--brand-text": brandText } as CSSProperties}
    >
      <div className="flex items-center gap-2.5 px-5 pb-2 pt-6">
        {orgData?.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={orgData.logoUrl} alt={orgLabel ?? "Organization logo"} className="h-9 w-9 rounded-lg bg-white/10 object-contain" />
        ) : (
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg text-lg font-bold text-white"
            style={{ backgroundColor: "var(--brand)" }}
          >
            {(orgLabel ?? "S").charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <div className="text-[15px] font-semibold leading-tight text-white">StyleCore PLM</div>
          <div className="text-[11px] leading-tight text-slate-400">{t(locale, "nav.tagline")}</div>
          {orgLabel && (
            <div className="text-[11px] font-medium leading-tight" style={{ color: "var(--brand-text)" }}>
              {orgLabel}
            </div>
          )}
        </div>
      </div>
      {user.role !== "SUPPLIER" && (
        <form action="/search" method="get" className="px-4 pt-4">
          <input
            type="search"
            name="q"
            placeholder={t(locale, "nav.searchPlaceholder")}
            aria-label="Global search"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none"
          />
        </form>
      )}
      <nav className="mt-4 min-h-0 flex-1 space-y-1 overflow-y-auto px-3">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <span className="w-4 text-center text-slate-400">{item.icon}</span>
            <span className="flex-1">{t(locale, item.key)}</span>
            {item.href === "/inbox" && unreadCount > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                {unreadCount}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="border-t border-slate-800 px-5 py-4">
        <div className="text-sm font-medium text-white">{user.name}</div>
        <div className="text-xs text-slate-400">{user.email}</div>
        <span className="mt-2 inline-block rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-indigo-300 ring-1 ring-inset ring-slate-700">
          {user.role}
        </span>
        <div className="mt-3 flex items-center justify-between gap-2">
          <form action={logoutAction}>
            <button type="submit" className="text-xs font-medium text-slate-400 hover:text-white">
              {t(locale, "common.signOut")} →
            </button>
          </form>
          <LocaleSwitcher locale={locale} dark />
        </div>
      </div>
    </aside>
  );
}
