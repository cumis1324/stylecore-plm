import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { changePasswordAction } from "@/app/actions/auth";
import { Card, Field, PageHeader, inputCls } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";

export const metadata: Metadata = { title: "Change password" };
export const dynamic = "force-dynamic";

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const locale = await getLocale();
  await requireUser();
  const { error, saved } = await searchParams;
  return (
    <div>
      <PageHeader title={t(locale, "page.password.title")} subtitle="Update the password for your own account." />
      <Card className="max-w-lg p-5">
        {error && (
          <div className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</div>
        )}
        {saved && (
          <div className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">
            Password updated.
          </div>
        )}
        <form action={changePasswordAction} className="space-y-4">
          <Field label="Current password">
            <input name="currentPassword" type="password" required className={inputCls} />
          </Field>
          <Field label="New password">
            <input name="newPassword" type="password" required className={inputCls} />
          </Field>
          <Field label="Confirm new password">
            <input name="confirmPassword" type="password" required className={inputCls} />
          </Field>
          <p className="text-xs text-slate-400">
            Passwords must be at least 10 characters and include uppercase, lowercase and a number.
          </p>
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
            Update password
          </button>
        </form>
      </Card>
    </div>
  );
}
