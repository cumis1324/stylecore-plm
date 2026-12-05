import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toCsv } from "@/lib/csv";
import { bomLineCost } from "@/lib/activity";

export const dynamic = "force-dynamic";

function download(csv: string, filename: string) {
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function GET(request: Request, { params }: { params: Promise<{ entity: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "SUPPLIER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { entity } = await params;
  const url = new URL(request.url);

  if (entity === "styles") {
    const styles = await prisma.style.findMany({ where: { orgId: user.orgId }, orderBy: { styleNumber: "asc" } });
    return download(
      toCsv(
        ["styleNumber", "name", "brand", "season", "category", "status", "targetPrice", "laborCost", "overheadCost", "targetDate"],
        styles.map((s) => [s.styleNumber, s.name, s.brand, s.season, s.category, s.status, s.targetPrice, s.laborCost, s.overheadCost, s.targetDate?.toISOString().slice(0, 10) ?? ""])
      ),
      "styles.csv"
    );
  }

  if (entity === "materials") {
    const materials = await prisma.material.findMany({ where: { orgId: user.orgId }, include: { supplier: true }, orderBy: { code: "asc" } });
    return download(
      toCsv(
        ["code", "name", "type", "composition", "color", "unit", "unitPrice", "supplier", "supplierId", "sustainabilityScore", "certifications", "carbonFactor"],
        materials.map((m) => [m.code, m.name, m.type, m.composition, m.color, m.unit, m.unitPrice, m.supplier?.name ?? "", m.supplierId ?? "", m.sustainabilityScore, m.certifications, m.carbonFactor])
      ),
      "materials.csv"
    );
  }

  if (entity === "bom") {
    const styleId = Number(url.searchParams.get("styleId"));
    if (!styleId) return NextResponse.json({ error: "styleId query parameter required" }, { status: 400 });
    const style = await prisma.style.findFirst({
      where: { id: styleId, orgId: user.orgId },
      include: { bomLines: { include: { material: true }, orderBy: { createdAt: "asc" } } },
    });
    if (!style) return NextResponse.json({ error: "Style not found" }, { status: 404 });
    return download(
      toCsv(
        ["styleNumber", "bomVersion", "materialCode", "materialName", "placement", "colorScope", "sizeScope", "quantity", "unit", "unitPrice", "wastePct", "lineCostInclWaste"],
        style.bomLines.map((l) => [
          style.styleNumber, style.bomVersion, l.material.code, l.material.name, l.placement,
          l.colorScope, l.sizeScope, l.quantity, l.unit, l.unitPrice, l.wastePct, bomLineCost(l).toFixed(2),
        ])
      ),
      `bom-${style.styleNumber}.csv`
    );
  }

  if (entity === "purchase-orders") {
    const pos = await prisma.purchaseOrder.findMany({
      where: { orgId: user.orgId },
      include: { style: true, supplier: true },
      orderBy: { createdAt: "desc" },
    });
    return download(
      toCsv(
        ["poNumber", "styleNumber", "styleName", "supplier", "quantity", "sizeBreakdown", "unitPrice", "totalValue", "status", "exFactoryDate", "shipDate"],
        pos.map((p) => [
          p.poNumber, p.style.styleNumber, p.style.name, p.supplier.name, p.quantity, p.sizeBreakdown,
          p.unitPrice, (p.quantity * p.unitPrice).toFixed(2), p.status,
          p.exFactoryDate?.toISOString().slice(0, 10) ?? "", p.shipDate?.toISOString().slice(0, 10) ?? "",
        ])
      ),
      "purchase-orders.csv"
    );
  }

  return NextResponse.json({ error: "Unknown export entity" }, { status: 404 });
}
