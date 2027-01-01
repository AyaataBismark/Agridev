import { cookies, headers } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_STEPUP_COOKIE,
  SESSION_IDLE_TIMEOUT_MS,
  SUPABASE_ACCESS_COOKIE,
  extractClientIp,
  getSessionSecret,
  verifyToken,
  type SignedSessionPayload,
  type SignedStepUpPayload,
} from "@/lib/server/security";

if (typeof window !== "undefined") {
  throw new Error("src/lib/server/adminAuth.ts must never be imported on the client.");
}

export interface VerifiedAdminSession {
  adminId: string;
  email: string;
  role: "admin";
  authMode: "supabase" | "passkey";
  aal: "aal1" | "aal2";
  ip: string;
}

export interface AuditLogRecord {
  id: string;
  admin_id: string;
  action: string;
  target_id: string;
  ip: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

// In-memory audit ring buffer for local zero-cost mode when Supabase isn't connected.
const localAuditRing: AuditLogRecord[] = [];

/**
 * Strictly server-only Supabase admin client.
 * Uses the server-only Supabase secret key (never NEXT_PUBLIC_!).
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function getSupabaseAnonServerClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Verifies a Supabase JWT server-side AND checks trusted profiles.role = 'admin'.
 */
async function verifySupabaseAdminJwt(
  jwt: string,
  ip: string
): Promise<VerifiedAdminSession | null> {
  const anon = getSupabaseAnonServerClient();
  const adminClient = getSupabaseAdminClient();
  if (!anon || !adminClient) return null;

  const { data: userData, error: userErr } = await anon.auth.getUser(jwt);
  if (userErr || !userData.user) return null;

  // Query trusted server-side profiles table using service-role client
  const { data: profile, error: profErr } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .single();

  if (profErr || !profile || profile.role !== "admin") return null;

  // Parse AAL (MFA assurance level) claim from verified JWT payload
  let aal: "aal1" | "aal2" = "aal1";
  try {
    const payload = JSON.parse(
      Buffer.from(jwt.split(".")[1] || "", "base64url").toString("utf8")
    ) as { aal?: string };
    if (payload.aal === "aal2") aal = "aal2";
  } catch {
    aal = "aal1";
  }

  return {
    adminId: userData.user.id,
    email: userData.user.email ?? "admin",
    role: "admin",
    authMode: "supabase",
    aal,
    ip,
  };
}

/**
 * Defense-in-depth admin verification for Server Components & Route Handlers.
 * NEVER trusts localStorage, query params, or client headers.
 * Fails CLOSED when secrets/sessions are missing or idle-expired.
 */
export async function verifyAdminSession(
  req?: Request
): Promise<VerifiedAdminSession | null> {
  const headerStore = req ? req.headers : await headers();
  const ip = extractClientIp(headerStore);

  // 1. Check Authorization: Bearer <supabase_jwt>
  const authHeader = headerStore.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const jwt = authHeader.slice(7).trim();
    if (jwt) {
      const verified = await verifySupabaseAdminJwt(jwt, ip);
      if (verified) return verified;
    }
    return null;
  }

  const cookieStore = await cookies();

  // 2. Check HttpOnly Supabase access token cookie (when Supabase auth is configured)
  const sbCookie = cookieStore.get(SUPABASE_ACCESS_COOKIE)?.value;
  if (sbCookie) {
    const verified = await verifySupabaseAdminJwt(sbCookie, ip);
    if (verified) return verified;
  }

  // 3. Check HMAC-signed server session cookie (with strict idle timeout)
  const secret = getSessionSecret();
  if (!secret) return null;

  const sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  const payload = verifyToken<SignedSessionPayload>(sessionToken, secret);
  if (!payload || payload.role !== "admin") return null;

  if (Date.now() - payload.lastSeen > SESSION_IDLE_TIMEOUT_MS) {
    return null; // Idle session expired
  }

  return {
    adminId: payload.sub,
    email: payload.email,
    role: "admin",
    authMode: payload.authMode,
    aal: payload.aal,
    ip,
  };
}

/**
 * Verifies short-lived step-up MFA / secondary passkey cookie (5 min)
 * OR Supabase MFA aal2 assurance for destructive actions / exports.
 */
export async function verifyAdminStepUp(
  session: VerifiedAdminSession
): Promise<boolean> {
  if (session.authMode === "supabase" && session.aal === "aal2") {
    return true;
  }
  const secret = getSessionSecret();
  if (!secret) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_STEPUP_COOKIE)?.value;
  const payload = verifyToken<SignedStepUpPayload>(token, secret);
  if (!payload || payload.sub !== session.adminId) return false;
  return true;
}

export async function recordAdminAudit(entry: {
  adminId: string;
  action: string;
  targetId: string;
  ip: string;
  metadata?: Record<string, unknown>;
}) {
  const record: AuditLogRecord = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    admin_id: entry.adminId,
    action: entry.action,
    target_id: entry.targetId,
    ip: entry.ip,
    timestamp: new Date().toISOString(),
    metadata: entry.metadata,
  };

  localAuditRing.unshift(record);
  if (localAuditRing.length > 200) localAuditRing.pop();

  const adminClient = getSupabaseAdminClient();
  if (adminClient) {
    await adminClient.from("admin_audit_log").insert({
      admin_id: record.admin_id,
      action: record.action,
      target_id: record.target_id,
      ip: record.ip,
      metadata: record.metadata ?? {},
    });
  }
}

export async function listAdminAuditLogs(limit = 50): Promise<AuditLogRecord[]> {
  const adminClient = getSupabaseAdminClient();
  if (adminClient) {
    const { data } = await adminClient
      .from("admin_audit_log")
      .select("id, admin_id, action, target_id, ip, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (data && data.length > 0) {
      return data.map((row) => ({
        id: String(row.id),
        admin_id: String(row.admin_id),
        action: String(row.action),
        target_id: String(row.target_id),
        ip: String(row.ip),
        timestamp: String(row.created_at),
        metadata: (row.metadata as Record<string, unknown>) ?? undefined,
      }));
    }
  }
  return localAuditRing.slice(0, limit);
}
