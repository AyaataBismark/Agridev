"use client";

import { useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  Tag,
  Truck,
  BarChart3,
  Recycle,
  Users,
  MapPin,
  Bell,
  Menu,
  X,
  Leaf,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Info,
  Tractor,
  Navigation,
  Store,
  Radio,
  Lock,
  LogIn,
  UserPlus,
  LogOut,
  Settings,
  HelpCircle,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { TwinLeafLogo } from "@/components/Artwork";
import type { NavSection, UserRole } from "@/types/agridev";

interface NavItem {
  id: NavSection;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    short: string;
    badgeBg: string;
    activePill: string;
    motto: string;
    persona: string;
    icon: typeof Tractor;
    nav: NavItem[];
  }
> = {
  Trader: {
    label: "Trader",
    short: "Trader",
    badgeBg: "bg-[#1D56D8] text-white",
    activePill: "bg-[#1D56D8] text-white",
    motto: "Less Food Waste.\nA Greener Future.",
    persona: "Madina Market Exchange",
    icon: Store,
    nav: [
      { id: "dashboard", label: "Dashboard", mobileLabel: "Home", icon: LayoutDashboard },
      { id: "listings", label: "Listings", mobileLabel: "Listings", icon: Tag },
      { id: "shipments", label: "Shipments", mobileLabel: "Track", icon: Truck },
      { id: "impact", label: "Impact Ledger", mobileLabel: "Impact", icon: BarChart3 },
      { id: "circular", label: "Circular Credits", mobileLabel: "Credits", icon: Recycle },
      { id: "pools", label: "Cooperative Pools", mobileLabel: "Pools", icon: Users },
      { id: "heatmap", label: "Market Heatmap", mobileLabel: "Heatmap", icon: MapPin },
    ],
  },
  Farmer: {
    label: "Farmer",
    short: "Farmer",
    badgeBg: "bg-[#059669] text-white",
    activePill: "bg-[#059669] text-white",
    motto: "Harvest Smart.\nProtect Every Crate.",
    persona: "Ama Mensah · Tamale Co-op",
    icon: Tractor,
    nav: [
      { id: "dashboard", label: "My Farm Home", mobileLabel: "Home", icon: Tractor },
      { id: "listings", label: "My Harvest Lots", mobileLabel: "Harvests", icon: Tag },
      { id: "pools", label: "Pickup Pools", mobileLabel: "Pools", icon: Users },
      { id: "circular", label: "Circular Credits", mobileLabel: "Credits", icon: Recycle },
      { id: "impact", label: "Income & Receipts", mobileLabel: "Income", icon: BarChart3 },
    ],
  },
  Driver: {
    label: "Driver",
    short: "Driver",
    badgeBg: "bg-[#0284C7] text-white",
    activePill: "bg-[#0284C7] text-white",
    motto: "On Time. Cold Chain.\nZero Spoilage.",
    persona: "Kofi Asante · #AG-482",
    icon: Navigation,
    nav: [
      { id: "dashboard", label: "Driver Cab HUD", mobileLabel: "Cab HUD", icon: Navigation },
      { id: "shipments", label: "Route & USSD", mobileLabel: "Route", icon: Radio },
      { id: "circular", label: "Return Backhaul", mobileLabel: "Backhaul", icon: Truck },
      { id: "pools", label: "Pool Manifests", mobileLabel: "Pools", icon: Users },
      { id: "impact", label: "Delivery Impact", mobileLabel: "Impact", icon: BarChart3 },
    ],
  },
  Buyer: {
    label: "Buyer",
    short: "Buyer",
    badgeBg: "bg-amber-500 text-white",
    activePill: "bg-amber-500 text-white",
    motto: "Fresh Produce.\nFair Rescue Prices.",
    persona: "East Legon Buyer",
    icon: Store,
    nav: [
      { id: "dashboard", label: "Dashboard", mobileLabel: "Home", icon: LayoutDashboard },
      { id: "listings", label: "Rescue Deals", mobileLabel: "Deals", icon: Tag },
      { id: "shipments", label: "Track Delivery", mobileLabel: "Track", icon: Truck },
      { id: "impact", label: "Climate Receipts", mobileLabel: "Receipts", icon: BarChart3 },
    ],
  },
};

export function AppShell({ children }: { children: ReactNode }) {
  const {
    state,
    activeSection,
    setActiveSection,
    setOfflineDrawerOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
    setAuthModalMode,
    logoutAccount,
    markNotificationsRead,
    kpis,
    toast,
    dismissToast,
  } = useAgriDev();

  const [notifOpen, setNotifOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState<"closed" | "settings" | "help">("closed");

  const lockedRole: UserRole = state.currentUser?.role ?? state.userRole;
  const meta = ROLE_META[lockedRole] ?? ROLE_META.Farmer;
  const RoleIcon = meta.icon;

  const handleNav = (id: NavSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-y-auto overscroll-contain bg-[#071D14] pb-[max(1rem,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)] text-white">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <button
          type="button"
          onClick={() => handleNav("dashboard")}
          className="flex items-center gap-3 text-left"
        >
          <TwinLeafLogo className="h-9 w-9 shrink-0" />
          <div>
            <span className="block text-xl font-extrabold tracking-tight text-white leading-none">
              AGRIDEV
            </span>
            <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <RoleIcon className="h-3 w-3" />
              {meta.label} Portal
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-emerald-200 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role Persona Card */}
      <div className="mx-3 mb-3 rounded-2xl border border-emerald-500/20 bg-white/8 px-3.5 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#22C55E] to-[#15803D] text-sm font-extrabold text-white shadow-sm">
            {(state.currentUser?.fullName ?? meta.persona).charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-extrabold text-white">
              {state.currentUser ? state.currentUser.fullName : meta.persona}
            </p>
            {state.currentUser ? (
              <p className="truncate text-[10px] text-emerald-200/80">
                {state.currentUser.region} &bull; {state.currentUser.ghanaPostGps}
              </p>
            ) : (
              <p className="truncate text-[10px] text-emerald-200/80">
                Preview Persona
              </p>
            )}
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#16A34A]/25 px-2 py-0.5 text-[9px] font-bold text-[#6EE755]">
              <CheckCircle2 className="h-2.5 w-2.5" />
              Verified
            </span>
          </div>
        </div>
      </div>

      {/* Primary Nav (tailored per role!) */}
      <nav className="flex-1 space-y-1 px-3 py-1" aria-label="Primary">
        {meta.nav.map(({ id, label, icon: Icon }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNav(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                isActive
                  ? "bg-gradient-to-r from-[#16A34A] to-[#059669] text-white shadow-sm"
                  : "text-emerald-100/85 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{label}</span>
              {id === "listings" && kpis.rescueTierCount > 0 && (
                <span className="ml-auto rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                  {kpis.rescueTierCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Motto Card + Settings/Help + Sign Out */}
      <div className="space-y-2 p-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setSupportModalOpen("settings");
            }}
            className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-2.5 py-2 text-xs font-semibold text-emerald-100 hover:bg-white/15"
          >
            <Settings className="h-3.5 w-3.5 text-emerald-300" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setSupportModalOpen("help");
            }}
            className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-2.5 py-2 text-xs font-semibold text-emerald-100 hover:bg-white/15"
          >
            <HelpCircle className="h-3.5 w-3.5 text-emerald-300" />
            <span>Support</span>
          </button>
        </div>
        {state.currentUser && (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              logoutAccount();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-xs font-bold text-emerald-100 hover:bg-white/15"
          >
            <LogOut className="h-4 w-4 text-emerald-300" />
            <span>Log Out</span>
          </button>
        )}
        <div className="rounded-xl border border-[#10B981]/60 bg-[#05150E] p-3.5">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#10B981]/15 text-[#34D399]">
              <Leaf className="h-4 w-4" />
            </div>
            <div>
              <p className="whitespace-pre-line text-xs font-semibold leading-snug text-emerald-100">
                {meta.motto}
              </p>
              <p className="mt-1 text-[10px] text-emerald-300/60">
                Earth Prize 2027 Pilot
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen min-h-[100dvh] overflow-x-hidden bg-[#F1F5F9] text-[#0F172A]">
      {/* Desktop Docked Sidebar (lg+) */}
      <aside className="relative z-30 hidden w-[232px] shrink-0 lg:block">
        <div className="sticky top-0 h-[100dvh]">{sidebarContent}</div>
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer (< lg) */}
      {mobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-900/55 backdrop-blur-xs lg:hidden"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-y-0 left-0 z-50 w-[268px] max-w-[85vw] overscroll-contain shadow-2xl sm:max-w-xs lg:hidden"
          >
            {sidebarContent}
          </aside>
        </>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen min-h-[100dvh] min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-2 bg-gradient-to-r from-[#072617] via-[#0B3621] to-[#0E4429] px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-white shadow-sm sm:gap-3 sm:px-6">
          {/* Left: Brand Title & Mobile Hamburger */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMobileMenuOpen(true);
              }}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white hover:bg-white/20 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <TwinLeafLogo className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight text-white sm:text-lg leading-tight">
                AGRIDEV
              </h1>
              <p className="truncate text-[10px] font-medium text-emerald-200/85 sm:text-[11px]">
                Grow &bull; Trade &bull; Thrive
              </p>
            </div>
          </div>

          {/* Center: Clickable Sync Status & Offline Queue Drawer Trigger */}
          <button
            type="button"
            onClick={() => setOfflineDrawerOpen(true)}
            title="Inspect offline sync queue, conflicts & network state"
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-all sm:gap-2 sm:px-3.5 ${
              state.isOfflineMode
                ? "border-amber-300/40 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30"
                : "border-emerald-400/30 bg-[#16A34A]/25 text-emerald-100 hover:bg-[#16A34A]/35"
            }`}
          >
            {state.isOfflineMode ? (
              <>
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Offline Queue Active</span>
                <span className="sm:hidden">Offline</span>
                {state.offlineQueue.length > 0 && (
                  <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-slate-950">
                    {state.offlineQueue.length}
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ADE80] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
                </span>
                <Wifi className="h-3.5 w-3.5 text-[#4ADE80]" />
                <span className="hidden sm:inline">System Online</span>
                <span className="sm:hidden">Online</span>
              </>
            )}
          </button>

          {/* Right: Login/Register + Notifications Bell + Locked Role Badge */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {state.currentUser ? (
              <button
                type="button"
                onClick={logoutAccount}
                title={`Signed in as ${state.currentUser.fullName} — click to log out`}
                aria-label="Log out"
                className="hidden min-h-[36px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 sm:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span>Logout</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAuthModalMode("login")}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
                >
                  <LogIn className="h-3.5 w-3.5 text-emerald-300" />
                  <span className="hidden sm:inline">Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalMode("register")}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#16A34A] px-2.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#15803D]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Register</span>
                </button>
              </div>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 sm:h-9 sm:w-9"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {kpis.unreadNotifications > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-xs">
                    {kpis.unreadNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 z-40 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                    <span className="text-xs font-bold text-slate-900">
                      Live Alerts ({state.notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationsRead();
                        setNotifOpen(false);
                      }}
                      className="text-[11px] font-semibold text-[#15803D] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                    {state.notifications.slice(0, 6).map((n) => (
                      <div key={n.id} className="px-4 py-3 hover:bg-slate-50">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-xs font-bold ${
                              n.severity === "amber"
                                ? "text-amber-700"
                                : n.severity === "emerald"
                                  ? "text-emerald-700"
                                  : "text-[#1D56D8]"
                            }`}
                          >
                            {n.title}
                          </span>
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {n.timestamp}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Static Non-Clickable Locked Role Badge */}
            <div
              aria-label={`Locked role: ${meta.label}`}
              title={`Account role is locked to ${meta.label}`}
              className="inline-flex cursor-default select-none items-center gap-1.5 rounded-full border border-emerald-400/30 bg-[#16A34A]/25 py-1 pl-1 pr-2 text-xs font-bold text-white shadow-xs sm:gap-2 sm:pr-3"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#22C55E] to-[#15803D] text-white"
              >
                <RoleIcon className="h-3.5 w-3.5" />
              </span>
              <span className="hidden sm:inline">{meta.label}</span>
              <Lock className="hidden h-3 w-3 shrink-0 text-emerald-200/80 sm:inline" aria-hidden="true" />
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 p-3 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:p-5 lg:p-6 lg:pb-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-900/60 bg-[#072617]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(7,38,23,0.35)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-1">
          {meta.nav.slice(0, 4).map(({ id, mobileLabel, icon: Icon }) => {
            const isActive = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`relative flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-bold transition-colors ${
                  isActive
                    ? "text-[#6EE755]"
                    : "text-emerald-100/75 hover:text-white"
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive
                      ? "bg-[#16A34A]/35 text-[#6EE755] ring-1 ring-[#4ADE80]/30"
                      : ""
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="max-w-full truncate">{mobileLabel}</span>
                {id === "listings" && kpis.rescueTierCount > 0 && (
                  <span className="absolute right-2 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-extrabold text-white">
                    {kpis.rescueTierCount}
                  </span>
                )}
              </button>
            );
          })}
          {meta.nav.length > 4 && (
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMobileMenuOpen(true);
              }}
              className="flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-bold text-emerald-100/75 hover:text-white"
              aria-label="More sections"
            >
              <span className="flex h-7 w-12 items-center justify-center rounded-full">
                <Menu className="h-[18px] w-[18px]" />
              </span>
              <span>More</span>
            </button>
          )}
        </div>
      </nav>

      {/* Settings / Help & Support Modal */}
      {supportModalOpen !== "closed" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={supportModalOpen === "settings" ? "Account Settings" : "Help & Support"}
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setSupportModalOpen("closed")}
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#E2EAE5] bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#071B20] to-[#047A43] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                {supportModalOpen === "settings" ? (
                  <Settings className="h-5 w-5 text-[#A3E635]" />
                ) : (
                  <HelpCircle className="h-5 w-5 text-[#A3E635]" />
                )}
                <h3 className="text-sm font-extrabold">
                  {supportModalOpen === "settings" ? "Account & Display Settings" : "Help & Farmer Support"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSupportModalOpen("closed")}
                className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/15"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-xs text-[#17251E]">
              {supportModalOpen === "settings" ? (
                <>
                  <div className="rounded-2xl border border-[#E2EAE5] bg-[#F3F7F5] p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#718078]">
                      Verified Account
                    </p>
                    <p className="mt-1 text-sm font-extrabold">
                      {state.currentUser?.fullName ?? meta.persona}
                    </p>
                    <p className="text-[#718078]">
                      Role: {meta.label} (Locked) &bull; {state.currentUser?.region ?? "Ghana"} &bull; {state.currentUser?.ghanaPostGps ?? "GM-045-8921"}
                    </p>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-[#E2EAE5] p-3.5">
                    <div>
                      <p className="font-bold">Offline Sync &amp; Queue</p>
                      <p className="text-[11px] text-[#718078]">
                        Inspect queued actions when signal drops
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSupportModalOpen("closed");
                        setOfflineDrawerOpen(true);
                      }}
                      className="rounded-full bg-[#047A43] px-3.5 py-1.5 font-bold text-white hover:bg-[#079B50]"
                    >
                      Open Queue
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-[#E2EAE5] bg-[#F3F7F5] p-3.5">
                    <p className="font-extrabold">24/7 Agronomist &amp; Dispatch Desk</p>
                    <p className="mt-1 text-[#718078]">
                      Dial <span className="font-mono font-bold text-[#047A43]">*713#</span> on any feature phone for offline waypoint check-ins, or contact Madina / Tamale Hub support.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E2EAE5] p-3.5">
                    <p className="font-extrabold">Rescue-Tier Auto Pricing</p>
                    <p className="mt-1 text-[#718078]">
                      Batches crossing 70% elapsed shelf life automatically drop -30% so you recover income before spoilage.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Toast Notification */}
      {toast && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-50 sm:left-auto sm:right-5 sm:max-w-sm lg:bottom-5">
          <div
            className={`flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-xl ${
              toast.tone === "emerald"
                ? "border-emerald-200"
                : toast.tone === "amber"
                  ? "border-amber-200"
                  : toast.tone === "rose"
                    ? "border-rose-200"
                    : "border-blue-200"
            }`}
          >
            <div
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                toast.tone === "emerald"
                  ? "bg-emerald-100 text-emerald-700"
                  : toast.tone === "amber"
                    ? "bg-amber-100 text-amber-700"
                    : toast.tone === "rose"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-blue-100 text-[#1D56D8]"
              }`}
            >
              {toast.tone === "amber" ? (
                <AlertTriangle className="h-4 w-4" />
              ) : toast.tone === "blue" ? (
                <Info className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900">{toast.title}</p>
              {toast.detail && (
                <p className="mt-0.5 text-xs text-slate-600">{toast.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={dismissToast}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
