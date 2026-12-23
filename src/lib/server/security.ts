import crypto from "node:crypto";

if (typeof window !== "undefined") {
  throw new Error("src/lib/server/security.ts must never be imported on the client.");
}

export const ADMIN_SESSION_COOKIE = "agridev_admin_session";
export const ADMIN_STEPUP_COOKIE = "agridev_admin_stepup";
export const SUPABASE_ACCESS_COOKIE = "agridev_sb_access";

export const SESSION_IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 min idle timeout
export const SESSION_MAX_AGE_SEC = 2 * 60 * 60; // 2 hr absolute lifetime
export const STEPUP_MAX_AGE_SEC = 5 * 60; // 5 min step-up MFA window

export interface SignedSessionPayload {
  sub: string;
  email: string;
  role: "admin";
  authMode: "supabase" | "passkey";
  aal: "aal1" | "aal2";
  iat: number; // issued at (ms)
  lastSeen: number; // last activity (ms)
  exp: number; // expires at (ms)
}

export interface SignedStepUpPayload {
  sub: string;
  method: "totp" | "passkey";
  iat: number;
  exp: number;
}

export function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.trim().length < 24) {
    return null;
  }
  return secret.trim();
}

export function getAdminPathSegment(): string | null {
  const seg = process.env.ADMIN_PATH_SEGMENT?.trim();
  if (!seg || seg.toLowerCase() === "admin" || seg.length < 12) {
    // Refuse default/guessable "admin" or overly short path segments (fail closed)
    return null;
  }
  return seg;
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    // Keep comparison work constant even on length mismatch
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function hmacSign(data: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function signToken<T extends object>(payload: T, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = hmacSign(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifyToken<T extends { exp: number }>(
  token: string | undefined | null,
  secret: string
): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = hmacSign(encoded, secret);
  if (!timingSafeEqualStr(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildSecureCookieOptions(maxAgeSec: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: maxAgeSec,
  };
}

export function extractClientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return headers.get("x-real-ip")?.trim().slice(0, 64) || "local";
}

// -----------------------------------------------------------------------------
// Sliding-window in-memory rate limiter (single-instance / pilot protection).
// For multi-region prod, swap the Map for Redis / Upstash Ratelimit.
// -----------------------------------------------------------------------------
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function securityNoIndexHeaders(extra?: Record<string, string>) {
  return {
    "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store, no-cache, must-revalidate, private",
    ...extra,
  };
}
