import { NextResponse } from "next/server";
import { buildOpenApiSpec } from "@/lib/openapi";

export const dynamic = "force-dynamic";

/** Public OpenAPI 3 description of the REST API v1. */
export async function GET() {
  return NextResponse.json(buildOpenApiSpec());
}
