"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n";

/** Persist the UI locale choice (EN/ID) in a long-lived cookie. */
export async function setLocaleAction(formData: FormData) {
  const v = String(formData.get("locale") || "");
  if (!isLocale(v)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, v, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
