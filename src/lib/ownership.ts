import type { NavSection, RegisteredAccount, Shipment, UserRole } from "@/types/agridev";
import type { LiveMapActor } from "@/lib/liveActors";

export const DEMO_USER_IDS: Record<UserRole, string> = {
  Farmer: "usr-demo-farmer",
  Driver: "usr-demo-driver",
  Buyer: "usr-demo-buyer",
  Trader: "usr-demo-trader",
};

export const ROLE_ALLOWED_SECTIONS: Record<UserRole, NavSection[]> = {
  Trader: [
    "dashboard",
    "listings",
    "shipments",
    "impact",
    "circular",
    "pools",
    "heatmap",
  ],
  Farmer: ["dashboard", "listings", "pools", "circular", "impact"],
  Driver: ["dashboard", "shipments", "circular", "pools", "impact"],
  Buyer: ["dashboard", "listings", "shipments", "impact"],
};

export function isSectionAllowedForRole(role: UserRole, section: NavSection): boolean {
  return (ROLE_ALLOWED_SECTIONS[role] ?? ["dashboard"]).includes(section);
}

/**
 * Returns true ONLY if the authenticated user is a direct party to this delivery:
 * - Farmer: shipment.farmerId === user.id
 * - Driver: shipment.driverId === user.id
 * - Buyer: shipment.buyerId === user.id
 * - Trader: shipment.traderId === user.id
 */
export function isUserPartyToShipment(
  shipment: Shipment,
  user: RegisteredAccount | null | undefined
): boolean {
  if (!user) return false;
  return (
    shipment.farmerId === user.id ||
    shipment.driverId === user.id ||
    shipment.buyerId === user.id ||
    shipment.traderId === user.id
  );
}

/**
 * Filters map actor markers strictly to parties belonging to the current user's
 * own assigned deliveries. Never exposes other users' live GPS pins.
 */
export function isActorVisibleToUser(
  actor: LiveMapActor,
  user: RegisteredAccount | null | undefined
): boolean {
  if (!user) return false;
  return (
    actor.farmerId === user.id ||
    actor.driverId === user.id ||
    actor.buyerId === user.id ||
    actor.traderId === user.id
  );
}
