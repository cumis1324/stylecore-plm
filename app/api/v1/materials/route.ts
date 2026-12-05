import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkApiKey, pagination, pageMeta } from "@/lib/api";
import { getApiOrg } from "@/lib/apiv1";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!checkApiKey(request)) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
  const url = new URL(request.url);
  const { limit, offset } = pagination(url);
  const org = await getApiOrg();
  if (!org) return NextResponse.json({ data: [], meta: pageMeta(0, limit, offset) });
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
