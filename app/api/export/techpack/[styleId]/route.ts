import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { bomLineCost } from "@/lib/activity";

export const dynamic = "force-dynamic";

/** Download a style's tech pack as an .xlsx workbook (Style Info / BOM / Measurements). */
export async function GET(_request: Request, { params }: { params: Promise<{ styleId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user, "STYLES", "VIEW"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { styleId } = await params;
  const style = await prisma.style.findFirst({
    where: { id: Number(styleId), orgId: user.orgId },
    include: {
      bomLines: { include: { material: true }, orderBy: { createdAt: "asc" } },
      techPack: { include: { measurements: true } },
    },
  });
  if (!style) return NextResponse.json({ error: "Style not found" }, { status: 404 });

  const wb = new ExcelJS.Workbook();
  wb.creator = "StyleCore PLM";
  wb.created = new Date();

  const headerFill: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4F46E5" } };
  const headerFont: Partial<ExcelJS.Font> = { bold: true, color: { argb: "FFFFFFFF" } };
  const styleHeader = (ws: ExcelJS.Worksheet, cols: number) => {
    const row = ws.getRow(1);
    for (let c = 1; c <= cols; c++) {
      row.getCell(c).fill = headerFill;
      row.getCell(c).font = headerFont;
    }
  };

  // ---- Style Info ----
  const info = wb.addWorksheet("Style Info");
  info.columns = [
    { header: "Field", key: "field", width: 24 },
    { header: "Value", key: "value", width: 60 },
  ];
  const tp = style.techPack;
  const infoRows: [string, string | number][] = [
    ["Style number", style.styleNumber],
    ["Name", style.name],
    ["Brand", style.brand],
    ["Season", style.season],
    ["Category", style.category],
    ["Status", style.status],
    ["Target price", style.targetPrice],
    ["Labor cost", style.laborCost],
    ["Overhead cost", style.overheadCost],
    ["Target date", style.targetDate ? style.targetDate.toISOString().slice(0, 10) : ""],
    ["Actual date", style.actualDate ? style.actualDate.toISOString().slice(0, 10) : ""],
    ["Created", style.createdAt.toISOString().slice(0, 10)],
    ["Last updated", style.updatedAt.toISOString().slice(0, 10)],
    ["Description", style.description],
    ["Tech pack version", tp?.version ?? 1],
    ["Construction", tp?.construction ?? ""],
    ["Care instructions", tp?.careInstructions ?? ""],
  ];
  for (const [field, value] of infoRows) info.addRow({ field, value });
  styleHeader(info, 2);

  // ---- BOM ----
  const bom = wb.addWorksheet("BOM");
  bom.columns = [
    { header: "Material code", key: "code", width: 16 },
    { header: "Material name", key: "name", width: 30 },
    { header: "Placement", key: "placement", width: 16 },
    { header: "Color scope", key: "colorScope", width: 13 },
    { header: "Size scope", key: "sizeScope", width: 12 },
    { header: "Quantity", key: "quantity", width: 11 },
    { header: "Unit", key: "unit", width: 9 },
    { header: "Unit price", key: "unitPrice", width: 12 },
    { header: "Waste %", key: "wastePct", width: 10 },
    { header: "Line cost", key: "lineCost", width: 13 },
  ];
  for (const l of style.bomLines) {
    bom.addRow({
      code: l.material.code,
      name: l.material.name,
      placement: l.placement,
      colorScope: l.colorScope,
      sizeScope: l.sizeScope,
      quantity: l.quantity,
      unit: l.unit,
      unitPrice: l.unitPrice,
      wastePct: l.wastePct,
      lineCost: Number(bomLineCost(l).toFixed(2)),
    });
  }
  styleHeader(bom, bom.columns.length);

  // ---- Measurements ----
  const meas = wb.addWorksheet("Measurements");
  meas.columns = [
    { header: "Point of measure", key: "point", width: 28 },
    { header: "S", key: "sizeS", width: 12 },
    { header: "M", key: "sizeM", width: 12 },
    { header: "L", key: "sizeL", width: 12 },
    { header: "Tolerance", key: "tolerance", width: 12 },
  ];
  for (const m of tp?.measurements ?? []) {
    meas.addRow({ point: m.point, sizeS: m.sizeS, sizeM: m.sizeM, sizeL: m.sizeL, tolerance: m.tolerance });
  }
  styleHeader(meas, meas.columns.length);

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="techpack-${style.styleNumber}.xlsx"`,
    },
  });
}
