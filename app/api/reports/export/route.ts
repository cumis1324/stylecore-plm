import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { REPORT_DEFS } from "@/lib/reports";
import { toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

/** CSV download for a report-builder result (same params as /reports). */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "SUPPLIER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const url = new URL(request.url);
  const entity = url.searchParams.get("entity") || "styles";
  const def = REPORT_DEFS[entity];
  if (!def) return NextResponse.json({ error: "Unknown report entity" }, { status: 404 });
  const status = url.searchParams.get("status") || undefined;
  const colsParam = url.searchParams.getAll("cols").join(",");
  const cols = def.columns.filter((c) => !colsParam || colsParam.split(",").includes(c.key));
  const rows = await def.fetchRows(status, user.orgId);
  const csv = toCsv(cols.map((c) => c.label), rows.map((r) => cols.map((c) => r[c.key] ?? "")));
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="report-${entity}.csv"`,
    },
  });
}
