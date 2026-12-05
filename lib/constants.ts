export const ROLES = ["ADMIN", "MERCHANDISER", "DESIGNER", "SUPPLIER"] as const;
export type Role = (typeof ROLES)[number];

export const STYLE_STATUSES = [
  "CONCEPT",
  "DEVELOPMENT",
  "SAMPLE",
  "COSTING",
  "PRODUCTION",
  "COMPLETED",
] as const;
export type StyleStatus = (typeof STYLE_STATUSES)[number];

export const STYLE_STATUS_LABELS: Record<string, string> = {
  CONCEPT: "Concept",
  DEVELOPMENT: "Development",
  SAMPLE: "Sample",
  COSTING: "Costing",
  PRODUCTION: "Production",
  COMPLETED: "Completed",
};

export const CATEGORIES = [
  "Dresses",
  "Outerwear",
  "Knitwear",
  "Denim",
  "Activewear",
  "Tailoring",
  "Shirting",
] as const;

export const SEASONS = ["SS26", "AW26", "SS27", "AW27", "RESORT26"] as const;

export const BRANDS = ["ATELIER NOIR", "STUDIO BASICS", "NORDLYS"] as const;

export const MATERIAL_TYPES = ["Fabric", "Trim", "Packaging", "Label"] as const;

export const SAMPLE_TYPES = ["PROTO", "FIT", "PP", "SMS"] as const;
export const SAMPLE_TYPE_LABELS: Record<string, string> = {
  PROTO: "Proto",
  FIT: "Fit",
  PP: "Pre-Production (PP)",
  SMS: "Salesman (SMS)",
};

export const SAMPLE_STATUSES = [
  "REQUESTED",
  "IN_PRODUCTION",
  "SHIPPED",
  "RECEIVED",
  "APPROVED",
  "REJECTED",
] as const;
export const SAMPLE_STATUS_LABELS: Record<string, string> = {
  REQUESTED: "Requested",
  IN_PRODUCTION: "In Production",
  SHIPPED: "Shipped",
  RECEIVED: "Received",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const RFQ_STATUSES = ["OPEN", "QUOTES_RECEIVED", "AWARDED", "CLOSED"] as const;
export const RFQ_STATUS_LABELS: Record<string, string> = {
  OPEN: "Open",
  QUOTES_RECEIVED: "Quotes Received",
  AWARDED: "Awarded",
  CLOSED: "Closed",
};

export const QUOTE_STATUSES = ["SUBMITTED", "AWARDED", "REJECTED"] as const;

export const APPROVAL_ENTITY_TYPES = ["STYLE", "TECHPACK", "SAMPLE", "COSTSCENARIO"] as const;
export const APPROVAL_ENTITY_LABELS: Record<string, string> = {
  STYLE: "Style",
  TECHPACK: "Tech Pack",
  SAMPLE: "Sample",
  COSTSCENARIO: "Cost Scenario",
};
export const APPROVAL_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;

export const QUALITY_TYPES = ["LAB_DIP", "STRIKE_OFF", "TEST_REPORT", "INSPECTION", "CAPA"] as const;
export const QUALITY_TYPE_LABELS: Record<string, string> = {
  LAB_DIP: "Lab Dip",
  STRIKE_OFF: "Strike-Off",
  TEST_REPORT: "Test Report",
  INSPECTION: "Inspection",
  CAPA: "CAPA",
};
export const QUALITY_STATUSES = ["PENDING", "SUBMITTED", "IN_PROGRESS", "APPROVED", "REJECTED", "CLOSED"] as const;
export const QUALITY_RESULTS = ["PENDING", "PASS", "FAIL"] as const;

export const PO_STATUSES = ["ISSUED", "IN_PRODUCTION", "QC", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
export const PO_STATUS_LABELS: Record<string, string> = {
  ISSUED: "Issued",
  IN_PRODUCTION: "In Production",
  QC: "QC",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
export const WIP_STAGES = ["Fabric booked", "Cutting", "Sewing", "Washing / Finishing", "QC", "Packing"] as const;

export const SIZE_RUN = ["XS", "S", "M", "L", "XL"] as const;

export const MILESTONE_STATUSES = ["PENDING", "IN_PROGRESS", "DONE"] as const;
export const MILESTONE_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  DONE: "Done",
};

export const PACKAGING_TYPES = ["MAIN_LABEL", "HANGTAG", "POLYBAG", "CARTON", "CARE_LABEL", "OTHER"] as const;
export const PACKAGING_TYPE_LABELS: Record<string, string> = {
  MAIN_LABEL: "Main Label",
  HANGTAG: "Hangtag",
  POLYBAG: "Polybag",
  CARTON: "Carton",
  CARE_LABEL: "Care Label",
  OTHER: "Other",
};
export const PROOF_STATUSES = ["DRAFT", "IN_PROOF", "APPROVED", "CHANGES_REQUESTED"] as const;
export const PROOF_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  IN_PROOF: "In Proof",
  APPROVED: "Approved",
  CHANGES_REQUESTED: "Changes Requested",
};

export const MATERIAL_ORDER_STATUSES = ["DRAFT", "ORDERED", "PARTIALLY_RECEIVED", "RECEIVED", "CANCELLED"] as const;
export const MATERIAL_ORDER_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  ORDERED: "Ordered",
  PARTIALLY_RECEIVED: "Partially Received",
  RECEIVED: "Received",
  CANCELLED: "Cancelled",
};

export const CR_ENTITY_TYPES = ["STYLE", "SUPPLIER", "MATERIAL", "PO"] as const;
export const CR_ENTITY_LABELS: Record<string, string> = {
  STYLE: "Style",
  SUPPLIER: "Supplier",
  MATERIAL: "Material",
  PO: "Purchase Order",
};
export const CR_CHANGE_TYPES = ["STATUS", "TARGET_PRICE", "OTHER"] as const;
export const CR_CHANGE_TYPE_LABELS: Record<string, string> = {
  STATUS: "Status change",
  TARGET_PRICE: "Target price change",
  OTHER: "Other change",
};
export const CR_STATUSES = ["PENDING", "APPROVED", "APPLIED", "REJECTED"] as const;

export const CURRENCIES = [
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp" },
] as const;

export function money(n: number): string {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function toISODate(d: Date | null | undefined): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

export function isOverdue(due: Date | null | undefined, status: string): boolean {
  if (!due || status === "DONE" || status === "APPROVED" || status === "COMPLETED") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
}
