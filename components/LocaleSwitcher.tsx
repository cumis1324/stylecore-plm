import { setLocaleAction } from "@/app/actions/locale";
import type { Locale } from "@/lib/i18n";

/**
 * EN | ID language switcher (V7). Plain form posting to a server action that
 * persists the choice in the sc_locale cookie; works without client JS.
 * `dark` renders for dark backgrounds (sidebar, auth pages).
 */
export default function LocaleSwitcher({ locale, dark = false }: { locale: Locale; dark?: boolean }) {
  const base = "rounded-md px-2 py-1 text-[11px] font-semibold tracking-wide transition-colors";
  const activeCls = dark ? "bg-white/15 text-white" : "bg-indigo-600 text-white";
  const idleCls = dark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900";
  return (
    <form action={setLocaleAction} className="inline-flex items-center gap-1" aria-label="Language / Bahasa">
      <button type="submit" name="locale" value="en" className={`${base} ${locale === "en" ? activeCls : idleCls}`} aria-pressed={locale === "en"}>
        EN
      </button>
      <span className={dark ? "text-slate-600" : "text-slate-300"}>|</span>
      <button type="submit" name="locale" value="id" className={`${base} ${locale === "id" ? activeCls : idleCls}`} aria-pressed={locale === "id"}>
        ID
      </button>
    </form>
  );
}
