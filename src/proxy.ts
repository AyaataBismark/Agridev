import { NextResponse, type NextRequest } from "next/server";

const NO_INDEX_HEADERS: Record<string, string> = {
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
};

/**
 * Next.js 16 Edge/Server Proxy (replaces deprecated middleware.ts).
 * - Always hides /admin and /admin/* behind a stealth 404.
 * - Guards /api/admin/* (except /api/admin/login, which is strictly rate-limited)
 *   so unauthenticated requests never reach handlers.
 * - Adds noindex + anti-clickjacking headers on obfuscated admin route.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Stealth-hide /admin and /admin/* with a 404 so attackers cannot confirm existence
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: {
        ...NO_INDEX_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }

  // 2. Protect /api/admin/* endpoints (login route handles its own rate limiting)
  if (pathname.startsWith("/api/admin/")) {
    if (pathname === "/api/admin/login") {
      const res = NextResponse.next();
      Object.entries(NO_INDEX_HEADERS).forEach(([k, v]) => res.headers.set(k, v));
      return res;
    }

    const hasSessionCookie =
      Boolean(request.cookies.get("agridev_admin_session")?.value) ||
      Boolean(request.cookies.get("agridev_sb_access")?.value);
    const hasBearer =
      request.headers.get("authorization")?.toLowerCase().startsWith("bearer ") ??
      false;

    if (!hasSessionCookie && !hasBearer) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403, headers: NO_INDEX_HEADERS }
      );
    }

    const res = NextResponse.next();
    Object.entries(NO_INDEX_HEADERS).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }

  // 3. Apply strict noindex + security headers to the env-configured admin slug
  const secretSegment = process.env.ADMIN_PATH_SEGMENT?.trim();
  if (
    secretSegment &&
    secretSegment.length >= 12 &&
    (pathname === `/${secretSegment}` || pathname.startsWith(`/${secretSegment}/`))
  ) {
    const res = NextResponse.next();
    Object.entries(NO_INDEX_HEADERS).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
