/**
 * Supplier scorecard (V6). Pure math over pre-computed aggregates.
 *
 * Components (each 0–100 or null when there is no data):
 *  - on-time samples: samples received on/before their due date ÷ evaluated samples
 *  - quality pass rate: quality items with result PASS ÷ items with a decided result
 *  - PO delivery: delivered POs that arrived on/before ship (or ex-factory) date ÷ delivered POs
 *  - manual rating: supplier rating 0–5 normalized to %
 *
 * Composite = weighted mean of the available components
 * (30 / 30 / 25 / 15), re-normalized over the weights that have data.
 */

export interface ScorecardInput {
  samplesTotal: number; // samples with a due date that reached a received-state
  samplesOnTime: number;
  qualityPass: number;
  qualityFail: number;
  posDelivered: number;
  posOnTime: number;
  rating: number; // 0–5
}

export interface ScorecardComponent {
  key: "samples" | "quality" | "po" | "rating";
  label: string;
  pct: number | null;
  weight: number;
  detail: string;
}

export interface Scorecard {
  components: ScorecardComponent[];
  composite: number | null;
}

const pct = (num: number, den: number): number | null =>
  den > 0 ? Math.round((num / den) * 1000) / 10 : null;

export function computeScorecard(input: ScorecardInput): Scorecard {
  const components: ScorecardComponent[] = [
    {
      key: "samples",
      label: "On-time samples",
      pct: pct(input.samplesOnTime, input.samplesTotal),
      weight: 30,
      detail: `${input.samplesOnTime} of ${input.samplesTotal} received on time`,
    },
    {
      key: "quality",
      label: "Quality pass rate",
      pct: pct(input.qualityPass, input.qualityPass + input.qualityFail),
      weight: 30,
      detail: `${input.qualityPass} pass · ${input.qualityFail} fail`,
    },
    {
      key: "po",
      label: "PO delivery on time",
      pct: pct(input.posOnTime, input.posDelivered),
      weight: 25,
      detail: `${input.posOnTime} of ${input.posDelivered} delivered on time`,
    },
    {
      key: "rating",
      label: "Team rating",
      pct: Math.round(Math.min(5, Math.max(0, input.rating)) * 200) / 10,
      weight: 15,
      detail: `${input.rating.toFixed(1)} / 5`,
    },
  ];
  const available = components.filter((c) => c.pct !== null);
  const weightSum = available.reduce((s, c) => s + c.weight, 0);
  const composite =
    weightSum > 0
      ? Math.round((available.reduce((s, c) => s + (c.pct as number) * c.weight, 0) / weightSum) * 10) / 10
      : null;
  return { components, composite };
}
