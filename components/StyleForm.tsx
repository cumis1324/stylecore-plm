import type { Style } from "@prisma/client";
import { BRANDS, CATEGORIES, SEASONS, STYLE_STATUSES, toISODate } from "@/lib/constants";
import { statusLabel } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";
import { Field, inputCls } from "@/components/ui";

const selectCls = inputCls;

export default async function StyleForm({
  action,
  style,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  style?: Style;
  submitLabel: string;
}) {
  const locale = await getLocale();
  return (
    <form action={action} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {style && <input type="hidden" name="id" value={style.id} />}
      <Field label="Style number *">
        <input name="styleNumber" required defaultValue={style?.styleNumber ?? ""} placeholder="e.g. AN-2610" className={inputCls} />
      </Field>
      <Field label="Style name *">
        <input name="name" required defaultValue={style?.name ?? ""} placeholder="e.g. Linen Wrap Dress" className={inputCls} />
      </Field>
      <Field label="Brand">
        <select name="brand" defaultValue={style?.brand ?? BRANDS[0]} className={selectCls}>
          {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </Field>
      <Field label="Season">
        <select name="season" defaultValue={style?.season ?? SEASONS[0]} className={selectCls}>
          {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Field>
      <Field label="Category">
        <select name="category" defaultValue={style?.category ?? CATEGORIES[0]} className={selectCls}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Lifecycle status">
        <select name="status" defaultValue={style?.status ?? "CONCEPT"} className={selectCls}>
          {STYLE_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(locale, s)}</option>)}
        </select>
      </Field>
      <Field label="Target retail price (USD)">
        <input name="targetPrice" type="number" step="0.01" min="0" defaultValue={style?.targetPrice ?? 0} className={inputCls} />
      </Field>
      <Field label="Labor / CMT cost (USD)">
        <input name="laborCost" type="number" step="0.01" min="0" defaultValue={style?.laborCost ?? 0} className={inputCls} />
      </Field>
      <Field label="Overhead cost (USD)">
        <input name="overheadCost" type="number" step="0.01" min="0" defaultValue={style?.overheadCost ?? 0} className={inputCls} />
      </Field>
      <Field label="Target date">
        <input name="targetDate" type="date" defaultValue={toISODate(style?.targetDate)} className={inputCls} />
      </Field>
      {style && (
        <Field label="Actual completion date">
          <input name="actualDate" type="date" defaultValue={toISODate(style?.actualDate)} className={inputCls} />
        </Field>
      )}
      <div className="sm:col-span-2">
        <Field label="Description">
          <textarea name="description" rows={3} defaultValue={style?.description ?? ""} className={inputCls} placeholder="Design intent, key features, fabric story…" />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <button type="submit" className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
