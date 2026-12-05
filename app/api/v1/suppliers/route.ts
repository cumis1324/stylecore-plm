import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkApiKey, pagination, pageMeta } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!checkApiKey(request)) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
  const url = new URL(request.url);
  const { limit, offset } = pagination(url);
  const [total, suppliers] = await Promise.all([
    prisma.supplier.count(),
    prisma.supplier.findMany({ orderBy: { name: "asc" }, take: limit, skip: offset }),
  ]);
  return NextResponse.json({
    data: suppliers.map((s) => ({
      id: s.id, name: s.name, country: s.country, contactName: s.contactName,
      contactEmail: s.contactEmail, phone: s.phone, rating: s.rating, notes: s.notes,
    })),
    meta: pageMeta(total, limit, offset),
  });
}
