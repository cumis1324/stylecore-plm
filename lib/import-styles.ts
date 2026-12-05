import { STYLE_STATUSES } from "./constants";

/** One parsed styles-CSV data row (values already trimmed). */
export interface StyleCsvRow {
  styleNumber: string;
  name: string;
  brand: string;
  season: string;
  category: string;
  status: string;
  targetPrice: string;
  description: string;
}

export interface ValidStyleRow {
  styleNumber: string;
  name: string;
  brand: string;
  season: string;
  category: string;
  status: string;
  targetPrice: number;
  description: string;
}

export type StyleRowResult =
  | { ok: true; value: ValidStyleRow }
  | { ok: false; reason: string };

/**
 * Pure validation for one styles import row.
 * `seenStyleNumbers` holds style numbers already taken (existing in the org
 * or accepted from an earlier row of the same file) — duplicates are skipped.
 * `rowNumber` is the 1-based line number in the CSV file (header = line 1).
 */
export function validateStyleRow(
  row: StyleCsvRow,
  rowNumber: number,
  seenStyleNumbers: ReadonlySet<string>
): StyleRowResult {
  const at = `Row ${rowNumber}`;
  if (!row.styleNumber || !row.name) {
    return { ok: false, reason: `${at}: missing styleNumber or name` };
  }
  if (seenStyleNumbers.has(row.styleNumber)) {
    return { ok: false, reason: `${at}: duplicate styleNumber (${row.styleNumber})` };
  }
  const status = row.status ? row.status.toUpperCase() : "CONCEPT";
  if (!(STYLE_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, reason: `${at}: invalid status "${row.status}" (allowed: ${STYLE_STATUSES.join(", ")})` };
  }
  let targetPrice = 0;
  if (row.targetPrice) {
    targetPrice = Number(row.targetPrice);
    if (!Number.isFinite(targetPrice) || targetPrice < 0) {
      return { ok: false, reason: `${at}: invalid targetPrice "${row.targetPrice}"` };
    }
  }
  return {
    ok: true,
    value: {
      styleNumber: row.styleNumber,
      name: row.name,
      brand: row.brand,
      season: row.season,
      category: row.category,
      status,
      targetPrice,
      description: row.description,
    },
  };
}
