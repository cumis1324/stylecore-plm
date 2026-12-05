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
  const org = auth.org;
  const [total, materials] = await Promise.all([
    prisma.material.count({ where: { orgId: org.id } }),
    prisma.material.findMany({ where: { orgId: org.id }, include: { supplier: true }, orderBy: { code: "asc" }, take: limit, skip: offset }),
  ]);
  return NextResponse.json({
    data: materials.map((m) => ({
      id: m.id, code: m.code, name: m.name, type: m.type, composition: m.composition,
      color: m.color, unit: m.unit, unitPrice: m.unitPrice,
      sustainabilityScore: m.sustainabilityScore, certifications: m.certifications, carbonFactor: m.carbonFactor,
      supplier: m.supplier ? { id: m.supplier.id, name: m.supplier.name, country: m.supplier.country } : null,
    })),
    meta: pageMeta(total, limit, offset),
  });
}
