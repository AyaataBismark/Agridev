import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_STEPUP_COOKIE,
  SUPABASE_ACCESS_COOKIE,
  buildSecureCookieOptions,
  securityNoIndexHeaders,
} from "@/lib/server/security";
import { recordAdminAudit, verifyAdminSession } from "@/lib/server/adminAuth";

export async function POST(request: Request) {
  const session = await verifyAdminSession(request);
  if (session) {
    await recordAdminAudit({
      adminId: session.adminId,
      action: "ADMIN_LOGOUT",
      targetId: "session",
      ip: session.ip,
    });
  }

  const res = NextResponse.json({ ok: true }, { headers: securityNoIndexHeaders() });
  const cleared = buildSecureCookieOptions(0);
  res.cookies.set(ADMIN_SESSION_COOKIE, "", cleared);
  res.cookies.set(ADMIN_STEPUP_COOKIE, "", cleared);
  res.cookies.set(SUPABASE_ACCESS_COOKIE, "", cleared);
  return res;
}
