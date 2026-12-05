export interface ApprovalStep {
  name: string;
  approverRole: string;
  status: string; // PENDING | APPROVED | REJECTED
}

export function parseStepsJson(raw: string | null | undefined): ApprovalStep[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ApprovalStep[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseTemplateSteps(raw: string | null | undefined): { name: string; approverRole: string }[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as { name: string; approverRole: string }[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
