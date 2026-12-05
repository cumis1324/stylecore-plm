import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { duplicateStyle } from "@/lib/duplicate";
import { checkStyleLimit } from "@/lib/plans";

export const dynamic = "force-dynamic";

/** Duplicate a style (deep copy) and redirect to the copy. Used by the styles list. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));
  if (user.role === "SUPPLIER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = Number(new URL(request.url).searchParams.get("id"));
  const limitError = await checkStyleLimit(user.orgId);
  if (limitError) return NextResponse.redirect(new URL(`/styles?error=${encodeURIComponent(limitError)}`, request.url));
  const copy = await duplicateStyle(id, user.id, user.orgId);
  if (!copy) return NextResponse.redirect(new URL("/styles", request.url));
  revalidatePath("/styles");
  return NextResponse.redirect(new URL(`/styles/${copy.id}`, request.url));
}
