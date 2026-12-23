import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Stealth 404 on /admin and /admin/* so unauthorized scanners cannot confirm
 * that an admin portal exists.
 */
export default function HiddenAdminRoute() {
  notFound();
}
