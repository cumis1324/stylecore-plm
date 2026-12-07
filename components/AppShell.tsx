"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import type { Locale } from "@/lib/i18n";

interface ShellOrg {
  name: string;
  logoUrl?: string | null;
  brandColor?: string | null;
}

interface ShellUser {
  name: string;
  email: string;
  role: string;
  org?: ShellOrg | null;
}

/**
 * Responsive app shell: on desktop (>=lg) the sidebar is a static fixed
 * column; below lg it becomes a slide-in drawer controlled by the topbar
 * hamburger, with a dark overlay and body scroll lock. The drawer closes
 * on navigation (link click or any route change).
 */
export default function AppShell({
  user,
  unreadCount = 0,
  orgName,
  org,
  locale = "en",
  children,
}: {
  user: ShellUser;
  unreadCount?: number;
  orgName?: string;
  org?: ShellOrg | null;
  locale?: Locale;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the drawer whenever the route changes (covers back/forward and
  // programmatic navigation, not just link clicks). State is adjusted
  // during render per the React docs pattern for prop-derived resets.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  // Lock body scroll while the drawer is open on mobile.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open ]);

  const orgLabel = orgName ?? org?.name ?? user.org?.name;

  return (
    <div className="min-h-screen">
      {/* Mobile topbar (below lg only) */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 bg-slate-900 px-4 text-white print:hidden lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-xl leading-none hover:bg-slate-800"
        >
          ☰
        </button>
        <span className="text-[15px] font-semibold">StyleCore PLM</span>
        {orgLabel && <span className="truncate text-xs text-slate-400">{orgLabel}</span>}
      </header>

      {/* Dark overlay for the mobile drawer */}
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/60 print:hidden lg:hidden"
        />
      )}

      <Sidebar
        user={user}
        unreadCount={unreadCount}
        orgName={orgName}
        org={org}
        locale={locale}
        mobileOpen={open}
        onClose={() => setOpen(false)}
        onNavigate={() => setOpen(false)}
      />

      <main className="print-area px-5 pb-8 pt-[4.5rem] lg:ml-60 lg:px-10 lg:py-8">{children}</main>
    </div>
  );
}
