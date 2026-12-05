import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE, type Locale } from "./i18n";

/** Current UI locale from the sc_locale cookie (server components/actions only). */
export async function getLocale(): Promise<Locale> {
  try {
    const store = await cookies();
    const v = store.get(LOCALE_COOKIE)?.value;
    if (isLocale(v)) return v;
  } catch {
    // outside request scope
  }
  return "en";
}
