import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getAdminPathSegment, timingSafeEqualStr } from "@/lib/server/security";
import { verifyAdminSession } from "@/lib/server/adminAuth";
import { AdminGateLogin } from "@/components/admin/AdminGateLogin";
import { AdminSecureConsole } from "@/components/admin/AdminSecureConsole";

// Never prerender or cache the obfuscated admin route (Next.js 16 Cache Components).
export const instant = false;

export const metadata: Metadata = {
  title: "Restricted",
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Obfuscated Admin Entry Point driven strictly by server env ADMIN_PATH_SEGMENT.
 * - Unset or mismatched slug => hard 404 (notFound).
 * - Valid slug, unauthenticated => minimal sign-in shell (zero admin data/bundle).
 * - Valid slug, verified admin => hardened AdminSecureConsole.
 */
export default async function ObfuscatedAdminPage({
  params,
}: {
  params: Promise<{ adminSlug: string }>;
}) {
  await connection();
  const { adminSlug } = await params;
  const expectedSlug = getAdminPathSegment();

  if (!expectedSlug || !timingSafeEqualStr(adminSlug, expectedSlug)) {
    notFound();
  }

  const session = await verifyAdminSession();
  if (!session) {
    return <AdminGateLogin />;
  }

  return (
    <AdminSecureConsole
      adminEmail={session.email}
      authMode={session.authMode}
    />
  );
}
