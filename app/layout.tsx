import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";
import LocaleProvider from "@/components/LocaleProvider";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = {
  title: { default: "StyleCore PLM", template: "%s · StyleCore PLM" },
  description:
    "PLM software for fashion brands and garment manufacturers. Manage styles, BOM costing, tech packs, samples, supplier quotes and production tracking in one workspace.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className="h-full">
      <body className="min-h-full bg-slate-100 font-sans text-slate-900 antialiased">
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        <RegisterSW />
      </body>
    </html>
  );
}
