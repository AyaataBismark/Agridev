"use client";

import { AgriDevProvider, useAgriDev } from "@/context/AgriDevContext";
import { AppShell } from "@/components/AppShell";
import { DashboardView } from "@/components/DashboardView";
import { FarmerWorkspace } from "@/components/workspaces/FarmerWorkspace";
import { DriverWorkspace } from "@/components/workspaces/DriverWorkspace";
import { BuyerWorkspace } from "@/components/workspaces/BuyerWorkspace";
import { ListingsView } from "@/components/views/ListingsView";
import { ShipmentsView } from "@/components/views/ShipmentsView";
import { ImpactLedgerView } from "@/components/views/ImpactLedgerView";
import { CircularCreditsView } from "@/components/views/CircularCreditsView";
import { CooperativePoolsView } from "@/components/views/CooperativePoolsView";
import { MarketHeatmapView } from "@/components/views/MarketHeatmapView";
import { MethodologyDrawer } from "@/components/MethodologyDrawer";
import { OfflineQueueDrawer } from "@/components/OfflineQueueDrawer";
import { AuthModal } from "@/components/AuthModal";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";
import { isSectionAllowedForRole } from "@/lib/ownership";

function ActiveWorkspace() {
  const { state, activeSection } = useAgriDev();
  const lockedRole = state.currentUser?.role ?? state.userRole;
  const effectiveSection = isSectionAllowedForRole(lockedRole, activeSection)
    ? activeSection
    : "dashboard";

  if (effectiveSection === "dashboard") {
    switch (lockedRole) {
      case "Farmer":
        return <FarmerWorkspace />;
      case "Driver":
        return <DriverWorkspace />;
      case "Buyer":
        return <BuyerWorkspace />;
      default:
        return <DashboardView />;
    }
  }

  switch (effectiveSection) {
    case "listings":
      return <ListingsView />;
    case "shipments":
      return <ShipmentsView />;
    case "impact":
      return <ImpactLedgerView />;
    case "circular":
      return <CircularCreditsView />;
    case "pools":
      return <CooperativePoolsView />;
    case "heatmap":
      return <MarketHeatmapView />;
    default:
      return <DashboardView />;
  }
}

function AuthGatedShell() {
  const { state, hydrated } = useAgriDev();

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F1E36] text-xs font-semibold text-slate-300">
        Loading AGRIDEV...
      </div>
    );
  }

  // Mandatory Sign In / Register gate before accessing the app
  if (!state.currentUser) {
    return <AuthModal asGate />;
  }

  return (
    <>
      <AppShell>
        <ActiveWorkspace />
      </AppShell>
      <MethodologyDrawer />
      <OfflineQueueDrawer />
      <AuthModal />
    </>
  );
}

export function AgriDevApp() {
  return (
    <AgriDevProvider>
      <AuthGatedShell />
      <PwaInstallBanner />
    </AgriDevProvider>
  );
}
