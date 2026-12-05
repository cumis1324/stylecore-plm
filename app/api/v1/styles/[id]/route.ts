import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkApiKey } from "@/lib/api";
import { styleJson, getApiOrg } from "@/lib/apiv1";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!checkApiKey(request)) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
  const { id } = await params;
  const org = await getApiOrg();
  if (!org) return NextResponse.json({ error: "Style not found" }, { status: 404 });
  const style = await prisma.style.findFirst({
    where: { id: Number(id), orgId: org.id },
    include: {
      bomLines: { include: { material: true } },
      colors: true,
      sizes: true,
      variants: true,
    },
  });
  if (!style) return NextResponse.json({ error: "Style not found" }, { status: 404 });
  return NextResponse.json({
    data: {
      ...styleJson(style),
      bomLines: style.bomLines.map((l) => ({
        id: l.id, materialCode: l.material.code, materialName: l.material.name,
        placement: l.placement, colorScope: l.colorScope, sizeScope: l.sizeScope,
        quantity: l.quantity, unit: l.unit, unitPrice: l.unitPrice, wastePct: l.wastePct,
      })),
      colors: style.colors.map((c) => ({ id: c.id, name: c.name, code: c.code, hex: c.hex })),
      sizes: style.sizes.map((s) => ({ id: s.id, label: s.label })),
      skus: style.variants.filter((v) => v.active).map((v) => v.sku),
    },
  });
}
