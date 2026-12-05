import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { CURRENCIES } from "./constants";

export const CURRENCY_COOKIE = "sc_currency";

export type Rates = Record<string, number>;

/** Exchange rates for one organization: units of currency per 1 USD. USD is always 1. */
export async function getRates(orgId?: number): Promise<Rates> {
  const rates: Rates = { USD: 1 };
  try {
    const rows = await prisma.currencyRate.findMany({ where: orgId ? { orgId } : undefined });
    for (const r of rows) rates[r.code] = r.rate;
  } catch {
    // table may not exist yet during first build
  }
  for (const c of CURRENCIES) if (!(c.code in rates)) rates[c.code] = 1;
  return rates;
}

/** The currency the current user picked for costing displays (cookie-persisted). */
export async function getDisplayCurrency(): Promise<string> {
  try {
    const store = await cookies();
    const v = store.get(CURRENCY_COOKIE)?.value;
    if (v && CURRENCIES.some((c) => c.code === v)) return v;
  } catch {
    // outside request scope
  }
  return "USD";
}

export function convert(usd: number, code: string, rates: Rates): number {
  return usd * (rates[code] ?? 1);
}

/** Format a USD amount converted into the target currency. */
export function fmtMoney(usd: number, code: string, rates: Rates): string {
  const v = convert(usd, code, rates);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: code === "IDR" ? 0 : 2,
    }).format(v);
  } catch {
    return `${code} ${v.toFixed(2)}`;
  }
}
