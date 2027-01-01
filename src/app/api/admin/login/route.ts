import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  ADMIN_SESSION_COOKIE,
  SESSION_MAX_AGE_SEC,
  SUPABASE_ACCESS_COOKIE,
  buildSecureCookieOptions,
  checkRateLimit,
  extractClientIp,
  getSessionSecret,
  securityNoIndexHeaders,
  signToken,
  timingSafeEqualStr,
  type SignedSessionPayload,
} from "@/lib/server/security";
import { getSupabaseAdminClient, recordAdminAudit } from "@/lib/server/adminAuth";

export async function POST(request: Request) {
  const ip = extractClientIp(request.headers);
  const limit = checkRateLimit(`admin-login:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again later." },
      {
        status: 429,
        headers: securityNoIndexHeaders({
          "Retry-After": String(limit.retryAfterSec),
        }),
      }
    );
  }

  let body: { email?: string; passkey?: string } = {};
  try {
    body = (await request.json()) as { email?: string; passkey?: string };
  } catch {
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401, headers: securityNoIndexHeaders() }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const passkey = body.passkey ?? "";
  if (!email || !passkey) {
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401, headers: securityNoIndexHeaders() }
    );
  }

  // Path A: Supabase Auth + trusted server-side profiles.role === 'admin'
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbAnon =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminClient = getSupabaseAdminClient();

  if (sbUrl && sbAnon && adminClient) {
    const anon = createClient(sbUrl, sbAnon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await anon.auth.signInWithPassword({
      email,
      password: passkey,
    });
    if (!error && data.session && data.user) {
      const { data: profile } = await adminClient
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profile?.role === "admin") {
        await recordAdminAudit({
          adminId: data.user.id,
          action: "ADMIN_LOGIN",
          targetId: "session",
          ip,
          metadata: { mode: "supabase" },
        });
        const res = NextResponse.json(
          { ok: true, mode: "supabase" },
          { headers: securityNoIndexHeaders() }
        );
        res.cookies.set(
          SUPABASE_ACCESS_COOKIE,
          data.session.access_token,
          buildSecureCookieOptions(SESSION_MAX_AGE_SEC)
        );
        return res;
      }
    }
    await recordAdminAudit({
      adminId: "unknown",
      action: "ADMIN_LOGIN_FAILED",
      targetId: "session",
      ip,
      metadata: { mode: "supabase" },
    });
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401, headers: securityNoIndexHeaders() }
    );
  }

  // Path B: Server-env local pilot passkey (fails CLOSED if env vars are unset)
  const secret = getSessionSecret();
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPasskey = process.env.ADMIN_PASSKEY;

  if (!secret || !envEmail || !envPasskey || envPasskey.length < 12) {
    return NextResponse.json(
      { error: "Admin authentication is not configured on the server." },
      { status: 503, headers: securityNoIndexHeaders() }
    );
  }

  const emailOk = timingSafeEqualStr(email, envEmail);
  const keyOk = timingSafeEqualStr(passkey, envPasskey);
  if (!emailOk || !keyOk) {
    await recordAdminAudit({
      adminId: "unknown",
      action: "ADMIN_LOGIN_FAILED",
      targetId: "session",
      ip,
      metadata: { mode: "passkey" },
    });
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401, headers: securityNoIndexHeaders() }
    );
  }

  const now = Date.now();
  const payload: SignedSessionPayload = {
    sub: `env-admin:${envEmail}`,
    email: envEmail,
    role: "admin",
    authMode: "passkey",
    aal: "aal1",
    iat: now,
    lastSeen: now,
    exp: now + SESSION_MAX_AGE_SEC * 1000,
  };

  await recordAdminAudit({
    adminId: payload.sub,
    action: "ADMIN_LOGIN",
    targetId: "session",
    ip,
    metadata: { mode: "passkey" },
  });

  const res = NextResponse.json(
    { ok: true, mode: "passkey" },
    { headers: securityNoIndexHeaders() }
  );
  res.cookies.set(
    ADMIN_SESSION_COOKIE,
    signToken(payload, secret),
    buildSecureCookieOptions(SESSION_MAX_AGE_SEC)
  );
  return res;
}
