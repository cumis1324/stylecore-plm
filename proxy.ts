import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Route guard for the vendor portal: users with the SUPPLIER role may only
 * use /portal (plus login and API export routes they are entitled to).
 * The session payload is decoded here only to decide the redirect — every
 * page and query still enforces authorization server-side.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/portal") || pathname.startsWith("/api/")) {
    return NextResponse.next();
  }
  const token = request.cookies.get("stylecore_session")?.value;
  if (!token) return NextResponse.next();
  try {
    const payload = token.split(".")[0];
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.role === "SUPPLIER") {
      return NextResponse.redirect(new URL("/portal", request.url));
    }
  } catch {
    // malformed token — let the app layout handle authentication
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
