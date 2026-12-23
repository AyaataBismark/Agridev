import { NextResponse } from "next/server";
import { checkRateLimit, securityNoIndexHeaders } from "@/lib/server/security";
import {
  getSupabaseAdminClient,
  recordAdminAudit,
  verifyAdminSession,
  verifyAdminStepUp,
} from "@/lib/server/adminAuth";

/**
 * Destructive listing delete — requires verified admin session, step-up MFA,
 * and uses server-only SUPABASE_SERVICE_ROLE_KEY.
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await verifyAdminSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: securityNoIndexHeaders() }
    );
  }

  const limit = checkRateLimit(`admin-delete:${session.adminId}`, 10, 60 * 1000);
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

  const { id } = await context.params;
  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    await recordAdminAudit({
      adminId: session.adminId,
      action: "ADMIN_DELETE_LISTING_DRYRUN",
      targetId: id,
      ip: session.ip,
    });
    return NextResponse.json(
      { ok: true, mode: "dryrun", deletedId: id },
      { headers: securityNoIndexHeaders() }
    );
  }

  const { error } = await adminClient.from("listings").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: "Action could not be completed." },
      { status: 400, headers: securityNoIndexHeaders() }
    );
  }

  await recordAdminAudit({
    adminId: session.adminId,
    action: "ADMIN_DELETE_LISTING",
    targetId: id,
    ip: session.ip,
  });

  return NextResponse.json(
    { ok: true, deletedId: id },
    { headers: securityNoIndexHeaders() }
  );
}
