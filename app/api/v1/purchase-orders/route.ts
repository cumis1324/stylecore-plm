import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkApiKey, pagination, pageMeta } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!checkApiKey(request)) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
  const url = new URL(request.url);
  const { limit, offset } = pagination(url);
  const status = url.searchParams.get("status") || undefined;
  const [total, pos] = await Promise.all([
    prisma.purchaseOrder.count({ where: status ? { status } : {} }),
    prisma.purchaseOrder.findMany({
      where: status ? { status } : {},
      include: { style: true, supplier: true },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    }),
  ]);
  return NextResponse.json({
    data: pos.map((p) => ({
      id: p.id, poNumber: p.poNumber,
      style: { id: p.style.id, styleNumber: p.style.styleNumber, name: p.style.name },
      supplier: { id: p.supplier.id, name: p.supplier.name, country: p.supplier.country },
      quantity: p.quantity, sizeBreakdown: p.sizeBreakdown, unitPrice: p.unitPrice,
      totalValue: Number((p.quantity * p.unitPrice).toFixed(2)), status: p.status,
      exFactoryDate: p.exFactoryDate?.toISOString() ?? null,
      shipDate: p.shipDate?.toISOString() ?? null,
    })),
    meta: pageMeta(total, limit, offset),
  });
}
