import { prisma } from "./prisma";
import { bomTotal } from "./activity";

export type ReportRow = Record<string, string | number>;

export interface ReportDef {
  label: string;
  statuses?: string[];
  statusField?: string;
  columns: { key: string; label: string }[];
  // orgId is an optional trailing param: when provided, rows are scoped to
  // that organization (multi-tenancy isolation). Callers that omit it (e.g.
  // app/(app)/reports/page.tsx) still compile but should pass it.
  fetchRows: (status?: string, orgId?: number) => Promise<ReportRow[]>;
}

const dstr = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

export const REPORT_DEFS: Record<string, ReportDef> = {
  styles: {
    label: "Styles",
    statuses: ["CONCEPT", "DEVELOPMENT", "SAMPLE", "COSTING", "PRODUCTION", "COMPLETED"],
    columns: [
      { key: "styleNumber", label: "Style Number" },
      { key: "name", label: "Name" },
      { key: "brand", label: "Brand" },
      { key: "season", label: "Season" },
      { key: "category", label: "Category" },
      { key: "status", label: "Status" },
      { key: "targetPrice", label: "Target Price" },
      { key: "unitCost", label: "Unit Cost" },
      { key: "laborCost", label: "Labor Cost" },
      { key: "overheadCost", label: "Overhead Cost" },
      { key: "targetDate", label: "Target Date" },
    ],
    fetchRows: async (status, orgId) => {
      const styles = await prisma.style.findMany({
        where: { ...(status ? { status } : {}), ...(orgId ? { orgId } : {}) },
        include: { bomLines: true },
        orderBy: { styleNumber: "asc" },
      });
      return styles.map((s) => ({
        styleNumber: s.styleNumber,
        name: s.name,
        brand: s.brand,
        season: s.season,
        category: s.category,
        status: s.status,
        targetPrice: s.targetPrice,
        unitCost: Number((bomTotal(s.bomLines) + s.laborCost + s.overheadCost).toFixed(2)),
        laborCost: s.laborCost,
        overheadCost: s.overheadCost,
        targetDate: dstr(s.targetDate),
      }));
    },
  },
  materials: {
    label: "Materials",
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "type", label: "Type" },
      { key: "composition", label: "Composition" },
      { key: "color", label: "Color" },
      { key: "unit", label: "Unit" },
      { key: "unitPrice", label: "Unit Price" },
      { key: "supplier", label: "Supplier" },
      { key: "sustainabilityScore", label: "Eco Score" },
      { key: "certifications", label: "Certifications" },
      { key: "carbonFactor", label: "kg CO2e / unit" },
    ],
    fetchRows: async (_status, orgId) => {
      const materials = await prisma.material.findMany({ where: orgId ? { orgId } : {}, include: { supplier: true }, orderBy: { code: "asc" } });
      return materials.map((m) => ({
        code: m.code,
        name: m.name,
        type: m.type,
        composition: m.composition,
        color: m.color,
        unit: m.unit,
        unitPrice: m.unitPrice,
        supplier: m.supplier?.name ?? "",
        sustainabilityScore: m.sustainabilityScore,
        certifications: m.certifications,
        carbonFactor: m.carbonFactor,
      }));
    },
  },
  samples: {
    label: "Samples",
    statuses: ["REQUESTED", "IN_PRODUCTION", "SHIPPED", "RECEIVED", "APPROVED", "REJECTED"],
    columns: [
      { key: "styleNumber", label: "Style" },
      { key: "type", label: "Type" },
      { key: "status", label: "Status" },
      { key: "supplier", label: "Supplier" },
      { key: "size", label: "Size" },
      { key: "quantity", label: "Qty" },
      { key: "dueDate", label: "Due Date" },
    ],
    fetchRows: async (status, orgId) => {
      const samples = await prisma.sample.findMany({
        // Sample has no orgId of its own; scope through its parent style.
        where: { ...(status ? { status } : {}), ...(orgId ? { style: { orgId } } : {}) },
        include: { style: true, supplier: true },
        orderBy: { createdAt: "desc" },
      });
      return samples.map((s) => ({
        styleNumber: s.style.styleNumber,
        type: s.type,
        status: s.status,
        supplier: s.supplier?.name ?? "",
        size: s.size,
        quantity: s.quantity,
        dueDate: dstr(s.dueDate),
      }));
    },
  },
  "purchase-orders": {
    label: "Purchase Orders",
    statuses: ["ISSUED", "IN_PRODUCTION", "QC", "SHIPPED", "DELIVERED", "CANCELLED"],
    columns: [
      { key: "poNumber", label: "PO Number" },
      { key: "styleNumber", label: "Style" },
      { key: "supplier", label: "Supplier" },
      { key: "quantity", label: "Qty" },
      { key: "unitPrice", label: "Unit Price" },
      { key: "totalValue", label: "Total Value" },
      { key: "status", label: "Status" },
      { key: "exFactoryDate", label: "Ex-Factory" },
    ],
    fetchRows: async (status, orgId) => {
      const pos = await prisma.purchaseOrder.findMany({
        where: { ...(status ? { status } : {}), ...(orgId ? { orgId } : {}) },
        include: { style: true, supplier: true },
        orderBy: { createdAt: "desc" },
      });
      return pos.map((p) => ({
        poNumber: p.poNumber,
        styleNumber: p.style.styleNumber,
        supplier: p.supplier.name,
        quantity: p.quantity,
        unitPrice: p.unitPrice,
        totalValue: Number((p.quantity * p.unitPrice).toFixed(2)),
        status: p.status,
        exFactoryDate: dstr(p.exFactoryDate),
      }));
    },
  },
  quality: {
    label: "Quality Items",
    statuses: ["PENDING", "SUBMITTED", "IN_PROGRESS", "APPROVED", "REJECTED", "CLOSED"],
    columns: [
      { key: "type", label: "Type" },
      { key: "title", label: "Title" },
      { key: "styleNumber", label: "Style" },
      { key: "supplier", label: "Supplier" },
      { key: "status", label: "Status" },
      { key: "result", label: "Result" },
      { key: "dueDate", label: "Due Date" },
    ],
    fetchRows: async (status, orgId) => {
      const items = await prisma.qualityItem.findMany({
        where: { ...(status ? { status } : {}), ...(orgId ? { orgId } : {}) },
        include: { style: true, supplier: true },
        orderBy: { createdAt: "desc" },
      });
      return items.map((q) => ({
        type: q.type,
        title: q.title,
        styleNumber: q.style?.styleNumber ?? "",
        supplier: q.supplier?.name ?? "",
        status: q.status,
        result: q.result,
        dueDate: dstr(q.dueDate),
      }));
    },
  },
};

export const REPORT_ENTITIES = Object.keys(REPORT_DEFS);
