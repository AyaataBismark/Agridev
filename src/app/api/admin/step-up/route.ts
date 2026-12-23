import { NextResponse } from "next/server";
import {
  ADMIN_STEPUP_COOKIE,
  STEPUP_MAX_AGE_SEC,
  buildSecureCookieOptions,
  checkRateLimit,
  getSessionSecret,
  securityNoIndexHeaders,
  signToken,
  timingSafeEqualStr,
  type SignedStepUpPayload,
} from "@/lib/server/security";
import { recordAdminAudit, verifyAdminSession } from "@/lib/server/adminAuth";

/**
 * Secondary step-up check (MFA / secondary passkey) required before destructive
 * admin actions such as deletes, payouts, or full evidence exports.
 */
export async function POST(request: Request) {
  const session = await verifyAdminSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: securityNoIndexHeaders() }
    );
  }

  const limit = checkRateLimit(`admin-stepup:${session.adminId}:${session.ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts." },
      {
        status: 429,
        headers: securityNoIndexHeaders({ "Retry-After": String(limit.retryAfterSec) }),
      }
    );
  }

  let body: { code?: string } = {};
  try {
    body = (await request.json()) as { code?: string };
  } catch {
    return NextResponse.json(
      { error: "Verification failed." },
      { status: 401, headers: securityNoIndexHeaders() }
    );
  }

  const code = (body.code ?? "").trim();
  const expected = process.env.ADMIN_STEPUP_CODE?.trim();
  const secret = getSessionSecret();

  if (!expected || expected.length < 6 || !secret) {
    return NextResponse.json(
      { error: "Step-up MFA is not configured on the server." },
      { status: 503, headers: securityNoIndexHeaders() }
    );
  }

  if (!timingSafeEqualStr(code, expected)) {
    await recordAdminAudit({
      adminId: session.adminId,
      action: "ADMIN_STEPUP_FAILED",
      targetId: "mfa",
      ip: session.ip,
    });
    return NextResponse.json(
      { error: "Verification failed." },
      { status: 401, headers: securityNoIndexHeaders() }
    );
  }

  const now = Date.now();
  const stepPayload: SignedStepUpPayload = {
    sub: session.adminId,
    method: "passkey",
    iat: now,
    exp: now + STEPUP_MAX_AGE_SEC * 1000,
  };

  await recordAdminAudit({
    adminId: session.adminId,
    action: "ADMIN_STEPUP_VERIFIED",
    targetId: "mfa",
    ip: session.ip,
  });

  const res = NextResponse.json(
    { ok: true, expiresInSec: STEPUP_MAX_AGE_SEC },
    { headers: securityNoIndexHeaders() }
  );
  res.cookies.set(
    ADMIN_STEPUP_COOKIE,
    signToken(stepPayload, secret),
    buildSecureCookieOptions(STEPUP_MAX_AGE_SEC)
  );
  return res;
}
