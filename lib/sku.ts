/** Canonical SKU format: <STYLE>-<COLORCODE>-<SIZELABEL>, e.g. AN-2602-NVY-XS. */
export function buildSku(styleNumber: string, colorCode: string, sizeLabel: string): string {
  return `${styleNumber}-${colorCode}-${sizeLabel}`;
}
