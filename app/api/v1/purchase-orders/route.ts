import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { pagination, pageMeta } from "@/lib/api";
import { authenticateApiRequest } from "@/lib/apiv1";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request);
  if (!auth) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
  const url = new URL(request.url);
  const { limit, offset } = pagination(url);
  const status = url.searchParams.get("status") || undefined;
  const org = auth.org;
  const where = { orgId: org.id, ...(status ? { status } : {}) };
  const [total, pos] = await Promise.all([
    prisma.purchaseOrder.count({ where }),
    prisma.purchaseOrder.findMany({
      where,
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
