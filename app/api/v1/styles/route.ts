import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { pagination, pageMeta } from "@/lib/api";
import { styleJson, authenticateApiRequest } from "@/lib/apiv1";
import { fireWebhook } from "@/lib/webhooks";
import { checkStyleLimit } from "@/lib/plans";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request);
  if (!auth) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
  const url = new URL(request.url);
  const { limit, offset } = pagination(url);
  const status = url.searchParams.get("status") || undefined;
  const org = auth.org;
  const where = { orgId: org.id, ...(status ? { status } : {}) };
  const [total, styles] = await Promise.all([
    prisma.style.count({ where }),
    prisma.style.findMany({
      where,
      include: { bomLines: true },
      orderBy: { styleNumber: "asc" },
      take: limit,
      skip: offset,
    }),
  ]);
  return NextResponse.json({ data: styles.map(styleJson), meta: pageMeta(total, limit, offset) });
}

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(request);
  if (!auth) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const styleNumber = String(body.styleNumber || "").trim();
  const name = String(body.name || "").trim();
  if (!styleNumber || !name) {
    return NextResponse.json({ error: "styleNumber and name are required" }, { status: 422 });
  }
  const org = auth.org;
  const exists = await prisma.style.findUnique({
    where: { orgId_styleNumber: { orgId: org.id, styleNumber } },
  });
  if (exists) return NextResponse.json({ error: `Style ${styleNumber} already exists` }, { status: 409 });
  const limitError = await checkStyleLimit(org.id);
  if (limitError) return NextResponse.json({ error: limitError, code: "PLAN_LIMIT" }, { status: 403 });
  const num = (v: unknown) => {
    const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
    return Number.isFinite(n) ? n : 0;
  };
  const style = await prisma.style.create({
    data: {
      orgId: org.id,
      styleNumber,
      name,
      brand: String(body.brand || "ATELIER NOIR"),
      season: String(body.season || "SS26"),
      category: String(body.category || "Dresses"),
      status: String(body.status || "CONCEPT"),
      description: String(body.description || ""),
      targetPrice: num(body.targetPrice),
      laborCost: num(body.laborCost),
      overheadCost: num(body.overheadCost),
      targetDate: body.targetDate ? new Date(String(body.targetDate)) : null,
    },
    include: { bomLines: true },
  });
  await prisma.techPack.create({ data: { styleId: style.id } });
  await fireWebhook(org.id, "style.created", {
    id: style.id, styleNumber: style.styleNumber, name: style.name, status: style.status,
  });
  return NextResponse.json({ data: styleJson(style) }, { status: 201 });
}
