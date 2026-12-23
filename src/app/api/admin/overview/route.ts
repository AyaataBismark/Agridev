import { NextResponse } from "next/server";
import { checkRateLimit, securityNoIndexHeaders } from "@/lib/server/security";
import {
  getSupabaseAdminClient,
  listAdminAuditLogs,
  recordAdminAudit,
  verifyAdminSession,
  verifyAdminStepUp,
} from "@/lib/server/adminAuth";

export async function GET(request: Request) {
  const session = await verifyAdminSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: securityNoIndexHeaders() }
    );
  }

  const limit = checkRateLimit(`admin-overview:${session.adminId}`, 30, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: securityNoIndexHeaders() }
    );
  }

  const adminClient = getSupabaseAdminClient();
  let counts = { listings: 0, shipments: 0, impactLedger: 0, pools: 0 };

  if (adminClient) {
    const [l, s, i, p] = await Promise.all([
      adminClient.from("listings").select("id", { count: "exact", head: true }),
      adminClient.from("shipments").select("id", { count: "exact", head: true }),
      adminClient.from("impact_ledger").select("id", { count: "exact", head: true }),
      adminClient.from("cooperative_pools").select("id", { count: "exact", head: true }),
    ]);
    counts = {
      listings: l.count ?? 0,
      shipments: s.count ?? 0,
      impactLedger: i.count ?? 0,
      pools: p.count ?? 0,
    };
  }

  const stepUpVerified = await verifyAdminStepUp(session);
  const auditLogs = await listAdminAuditLogs(40);

  await recordAdminAudit({
    adminId: session.adminId,
    action: "ADMIN_VIEW_OVERVIEW",
    targetId: "overview",
    ip: session.ip,
  });

  return NextResponse.json(
    {
      admin: {
        id: session.adminId,
        email: session.email,
        authMode: session.authMode,
        stepUpVerified,
      },
      supabaseConnected: Boolean(adminClient),
      counts,
      auditLogs,
    },
    { headers: securityNoIndexHeaders() }
  );
}
