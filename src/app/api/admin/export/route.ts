import { NextResponse } from "next/server";
import { checkRateLimit, securityNoIndexHeaders } from "@/lib/server/security";
import {
  getSupabaseAdminClient,
  listAdminAuditLogs,
  recordAdminAudit,
  verifyAdminSession,
  verifyAdminStepUp,
} from "@/lib/server/adminAuth";

/**
 * Privileged evidence export — requires BOTH verified admin session
 * AND active step-up MFA verification (5-min window).
 */
export async function POST(request: Request) {
  const session = await verifyAdminSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: securityNoIndexHeaders() }
    );
  }

  const limit = checkRateLimit(`admin-export:${session.adminId}`, 5, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: securityNoIndexHeaders() }
    );
  }

  const steppedUp = await verifyAdminStepUp(session);
  if (!steppedUp) {
    return NextResponse.json(
      { error: "Step-up verification required.", requiresStepUp: true },
      { status: 401, headers: securityNoIndexHeaders() }
    );
  }

  const adminClient = getSupabaseAdminClient();
  let ledgerEntries: unknown[] = [];
  if (adminClient) {
    const { data } = await adminClient
      .from("impact_ledger")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    ledgerEntries = data ?? [];
  }

  const auditLogs = await listAdminAuditLogs(100);

  await recordAdminAudit({
    adminId: session.adminId,
    action: "ADMIN_EXPORT_EVIDENCE",
    targetId: "impact_ledger",
    ip: session.ip,
    metadata: { rowCount: ledgerEntries.length },
  });

  return NextResponse.json(
    {
      exportedAt: new Date().toISOString(),
      exportedBy: session.email,
      budgetTotalUsd: 10000,
      ledgerEntries,
      auditLogs,
    },
    { headers: securityNoIndexHeaders() }
  );
}
