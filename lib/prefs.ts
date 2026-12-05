export interface DashboardPrefs {
  kpi: boolean;
  lifecycle: boolean;
  milestones: boolean;
  recent: boolean;
  activity: boolean;
}

export const DEFAULT_PREFS: DashboardPrefs = { kpi: true, lifecycle: true, milestones: true, recent: true, activity: true };

export function parsePrefs(data: string | undefined | null): DashboardPrefs {
  if (!data) return { ...DEFAULT_PREFS };
  try {
    const parsed = JSON.parse(data) as Partial<DashboardPrefs>;
    return {
      kpi: parsed.kpi !== false,
      lifecycle: parsed.lifecycle !== false,
      milestones: parsed.milestones !== false,
      recent: parsed.recent !== false,
      activity: parsed.activity !== false,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
