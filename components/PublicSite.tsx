import Link from "next/link";

/** Shared chrome for the public pages (landing, pricing, guide links). */
export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-lg font-bold text-white">S</span>
          <span className="text-[15px] font-semibold text-slate-900">
            StyleCore PLM
            <span className="block text-[11px] font-normal leading-tight text-slate-500">Product Lifecycle Management</span>
          </span>
        </Link>
        <nav className="ml-auto flex items-center gap-1 text-sm font-medium text-slate-600">
          <Link href="/pricing" className="rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-slate-900">Pricing</Link>
          <Link href="/login" className="rounded-lg px-3 py-2 hover:bg-slate-100 hover:text-slate-900">Sign in</Link>
          <Link href="/register" className="ml-2 rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500">
            Start free workspace
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-400">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-10 md:grid-cols-3">
        <div>
          <div className="mb-2 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 font-bold text-white">S</span>
            <span className="font-semibold text-white">StyleCore PLM</span>
          </div>
          <p className="text-sm">
            Product lifecycle management built for fashion and garment teams — from first concept to production, in one workspace.
          </p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">Product</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/pricing" className="hover:text-white">Pricing &amp; plans</Link></li>
            <li><Link href="/register" className="hover:text-white">Create a workspace</Link></li>
            <li><Link href="/login" className="hover:text-white">Sign in</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">For teams</h3>
          <ul className="space-y-2 text-sm">
            <li>Fashion brands &amp; private label</li>
            <li>Garment manufacturers</li>
            <li>Merchandising &amp; sourcing teams</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        StyleCore PLM — Product Lifecycle Management for fashion and garment product development teams.
      </div>
    </footer>
  );
}
