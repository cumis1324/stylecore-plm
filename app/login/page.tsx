import type { Metadata } from "next";
import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { inputCls, labelCls } from "@/components/ui";

export const metadata: Metadata = { title: "Sign in" };

const DEMO = [
  { role: "Admin", email: "admin@stylecore.demo", password: "admin123" },
  { role: "Merchandiser", email: "merch@stylecore.demo", password: "merch123" },
  { role: "Designer", email: "design@stylecore.demo", password: "design123" },
  { role: "Supplier", email: "supplier@stylecore.demo", password: "supplier123" },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500 text-2xl font-bold text-white">
            S
          </div>
          <h1 className="text-2xl font-semibold text-white">StyleCore PLM</h1>
          <p className="mt-1 text-sm text-slate-400">
            Product Lifecycle Management for fashion &amp; garment teams
          </p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Sign in to your workspace</h2>
          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
              {error}
            </div>
          )}
          <form action={loginAction} className="space-y-4">
            <label className="block">
              <span className={labelCls}>Email</span>
              <input name="email" type="email" required defaultValue="admin@stylecore.demo" className={inputCls} />
            </label>
            <label className="block">
              <span className={labelCls}>Password</span>
              <input name="password" type="password" required defaultValue="admin123" className={inputCls} />
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Sign in
            </button>
          </form>
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">Demo accounts</p>
            <div className="space-y-1.5">
              {DEMO.map((d) => (
                <div key={d.email} className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-medium text-slate-800">{d.role}</span>
                  <span className="font-mono">{d.email}</span>
                  <span className="font-mono text-slate-400">{d.password}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-slate-400">
          New to StyleCore?{" "}
          <a href="/register" className="font-medium text-indigo-300 hover:text-indigo-200">
            Create your organization workspace
          </a>
        </p>
        <p className="mt-2 text-center text-sm text-slate-400">
          <Link href="/" className="hover:text-slate-200">← Back to home</Link>
          <span className="mx-2 text-slate-600">·</span>
          <Link href="/pricing" className="hover:text-slate-200">See pricing &amp; plans</Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          StyleCore PLM — Product Lifecycle Management for fashion and garment product development teams.
        </p>
      </div>
    </div>
  );
}
