"use client";

import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Delete,
  Droplets,
  Leaf,
  MapPin,
  Navigation,
  Package,
  Radio,
  ShieldAlert,
  Snowflake,
  TreePine,
  Truck,
  Wallet,
  Wrench,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";

const CARGO_THUMBNAILS: Record<string, string> = {
  tomato:
    "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=400&q=80",
  maize:
    "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=400&q=80",
  plantain:
    "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=400&q=80",
  onion:
    "https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=400&q=80",
};

function getCargoThumb(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes("maize") || lower.includes("corn")) return CARGO_THUMBNAILS.maize;
  if (lower.includes("plantain")) return CARGO_THUMBNAILS.plantain;
  if (lower.includes("onion")) return CARGO_THUMBNAILS.onion;
  return CARGO_THUMBNAILS.tomato;
}

export function DriverWorkspace() {
  const {
    state,
    kpis,
    activeShipment,
    midRouteDivertShipment,
    submitUssdCheckIn,
    reserveBackhaul,
    availableDriverDeliveries,
    acceptDelivery,
    setActiveSection,
  } = useAgriDev();

  const [ussdInput, setUssdInput] = useState("*713*AG-482*NKW#");
  const [ussdFeedback, setUssdFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [tempChecked, setTempChecked] = useState(true);
  const [ventsChecked, setVentsChecked] = useState(true);
  const [cratedSecured, setCratedSecured] = useState(true);

  const driverName = state.currentUser?.fullName || "Kofi Asante";
  const completedCount =
    state.shipments.filter((s) => s.status === "delivered").length + 3;
  const earningsTodayGhs = 275;

  const handleQuickCheckIn = (code: string) => {
    if (!activeShipment) return;
    const raw = `*713*${activeShipment.trackingCode.replace("#", "")}*${code}#`;
    setUssdInput(raw);
    setUssdFeedback(submitUssdCheckIn(raw));
  };

  const handleDialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUssdFeedback(submitUssdCheckIn(ussdInput));
  };

  const keypadKeys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

  return (
    <div className="space-y-4">
      {/* Driver Hero Banner */}
      <section className="relative min-h-[156px] overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F3D24] via-[#165B33] to-[#1F7A44] p-4 text-white shadow-sm sm:min-h-[176px] sm:p-6">
        <div
          role="img"
          aria-label="AgriDev delivery driver in front of van"
          className="pointer-events-none absolute inset-y-0 right-0 w-[46%] bg-cover bg-top opacity-95 sm:w-[42%]"
          style={{ backgroundImage: "url('/images/driver-hero.jpg')" }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[48%] bg-gradient-to-r from-[#165B33] via-[#165B33]/35 to-transparent sm:w-[44%]" />

        <div className="relative z-10 max-w-[65%] sm:max-w-[60%]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/60 bg-white/10">
              <Navigation className="h-4 w-4 text-white" />
            </span>
            <h2 className="text-lg font-extrabold leading-tight tracking-tight sm:text-2xl">
              Welcome, {driverName}!
            </h2>
          </div>
          <p className="mt-1.5 text-xs text-emerald-50/90 sm:text-sm">
            Drive. Deliver. Feed Ghana.
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#84CC16] px-3.5 py-1 text-xs font-extrabold text-[#0F2918] shadow-xs">
            <span className="h-2 w-2 rounded-full bg-[#14532D]" />
            Online
          </span>
        </div>
      </section>

      {/* 4 Driver KPIs */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <button
          type="button"
          onClick={() => setActiveSection("shipments")}
          className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xs hover:border-emerald-300 sm:p-3.5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
              <MapPin className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-slate-600">
                Active Deliveries
              </p>
              <p className="text-base font-extrabold text-[#0F172A] sm:text-lg">
                {activeShipment ? "1" : "0"}{" "}
                <span className="text-[11px] font-semibold text-slate-500">
                  {activeShipment ? "On-going" : "Standby"}
                </span>
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        </button>

        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
            <Package className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-slate-600">
              Completed Today
            </p>
            <p className="text-base font-extrabold text-[#0F172A] sm:text-lg">
              {completedCount}{" "}
              <span className="text-[11px] font-bold text-[#16A34A]">&uarr;+30%</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <Wallet className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-slate-600">
              Earnings Today
            </p>
            <p className="truncate text-base font-extrabold text-[#0F172A] sm:text-lg">
              GH&#x20B5; {earningsTodayGhs}{" "}
              <span className="text-[11px] font-bold text-[#16A34A]">&uarr;+25%</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <Clock className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-slate-600">
              On Time Rate
            </p>
            <p className="flex items-center gap-1 text-base font-extrabold text-[#0F172A] sm:text-lg">
              98% <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Live Delivery Map + Current Delivery Card */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-2 xl:col-span-8">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#16A34A] sm:h-5 sm:w-5" />
              <h3 className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
                Live Delivery Map
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection("shipments")}
              className="inline-flex items-center gap-1 rounded-full bg-[#14532D] px-3 py-1 text-xs font-bold text-white hover:bg-[#0F3D24]"
            >
              <span>Full Map</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <LiveShipmentMap compact />
        </div>

        {/* Current Delivery Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-4">
          <div className="flex items-center justify-between bg-[#14532D] px-4 py-3 text-white">
            <h3 className="text-sm font-extrabold">Current Delivery</h3>
            {activeShipment && (
              <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#B45309]">
                In Progress
              </span>
            )}
          </div>

          {!activeShipment ? (
            <div className="p-5 text-center">
              <Truck className="mx-auto h-9 w-9 text-[#16A34A]" />
              <p className="mt-2 text-sm font-extrabold text-slate-900">
                No delivery assigned yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Accept an available job below to start your route.
              </p>
            </div>
          ) : (
            <div className="p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-extrabold text-[#0F172A]">
                  {activeShipment.trackingCode}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {activeShipment.mode} &bull; {activeShipment.speedKmh} km/h
                </span>
              </div>

              <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-2.5">
                <div
                  role="img"
                  aria-label={activeShipment.cargoTitle}
                  className="h-12 w-14 shrink-0 rounded-lg bg-cover bg-center"
                  style={{
                    backgroundImage: `url('${getCargoThumb(activeShipment.cargoTitle)}')`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-slate-900">
                    {activeShipment.cargoTitle}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    ({activeShipment.cargoWeightKg} kg) &bull; Shelf:{" "}
                    {activeShipment.remainingShelfLifeHours}h
                  </p>
                </div>
              </div>

              {/* 3-step timeline */}
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center gap-2.5 text-slate-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                  <div>
                    <p className="font-bold">Picked Up</p>
                    <p className="text-[10px] text-slate-400">
                      {activeShipment.originName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-[#DCFCE7] px-2.5 py-2 text-[#14532D]">
                  <Truck className="h-4 w-4 shrink-0 text-[#15803D]" />
                  <div>
                    <p className="font-extrabold">On the Way</p>
                    <p className="text-[10px] font-semibold">
                      ETA: {activeShipment.etaHours}h &bull; {activeShipment.currentSegment}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 text-slate-400">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[9px] font-bold text-slate-500">
                    &bull;
                  </span>
                  <p className="font-semibold">
                    Deliver to {activeShipment.destinationPostalCode}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextWp = activeShipment.waypoints.find((w) => !w.completed);
                    if (nextWp) {
                      handleQuickCheckIn(nextWp.code);
                    } else {
                      setActiveSection("shipments");
                    }
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#14532D] py-2.5 text-xs font-extrabold text-white hover:bg-[#0F3D24]"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Confirm Next Waypoint
                </button>
                <button
                  type="button"
                  onClick={() => midRouteDivertShipment(activeShipment.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-full bg-amber-400 px-3.5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                  title="Rescue Divert"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Divert
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom 3-Column Section: Available Jobs + Quick Tools + Delivery Impact */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Available Jobs */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
              <Briefcase className="h-4 w-4 text-[#16A34A]" />
              Available Jobs
            </h3>
            <span className="text-xs font-bold text-[#15803D]">
              {availableDriverDeliveries.length} open
            </span>
          </div>

          {availableDriverDeliveries.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
              No open deliveries right now. Check back soon.
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {availableDriverDeliveries.map((delivery) => (
                <div
                  key={delivery.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <div
                    role="img"
                    aria-label={delivery.cargoTitle}
                    className="h-14 w-16 shrink-0 rounded-lg bg-cover bg-center"
                    style={{
                      backgroundImage: `url('${getCargoThumb(delivery.cargoTitle)}')`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs font-extrabold text-[#0F172A]">
                      {delivery.trackingCode}
                    </p>
                    <p className="truncate text-[11px] font-semibold text-slate-700">
                      {delivery.cargoTitle} &bull; {delivery.cargoWeightKg} kg
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      <MapPin className="mr-0.5 inline h-3 w-3 text-[#16A34A]" />
                      {delivery.originName} &rarr; {delivery.destinationName}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="rounded-md bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                      GH&#x20B5; {delivery.driverPayoutGhs ?? 150}
                    </span>
                    <button
                      type="button"
                      onClick={() => acceptDelivery(delivery.id)}
                      className="rounded-full bg-[#14532D] px-3.5 py-1 text-[11px] font-extrabold text-white hover:bg-[#0F3D24]"
                    >
                      Accept
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Tools */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
            <Wrench className="h-4 w-4 text-[#16A34A]" />
            Quick Tools
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("driver-ussd-dialer")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#ECFDF5] p-3 text-center transition-colors hover:bg-[#DCFCE7]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#15803D] shadow-xs">
                <Radio className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-[#0F172A]">
                USSD Check-In (*713#)
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("driver-cold-chain")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#EFF6FF] p-3 text-center transition-colors hover:bg-blue-100"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0284C7] shadow-xs">
                <Snowflake className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-[#0F172A]">
                Cold-Chain Check
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection("circular")}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#FEF3C7]/70 p-3 text-center transition-colors hover:bg-[#FEF3C7]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#B45309] shadow-xs">
                <Package className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-[#0F172A]">
                Return Backhaul
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection("impact")}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#ECFDF5] p-3 text-center transition-colors hover:bg-[#DCFCE7]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#15803D] shadow-xs">
                <BarChart3 className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-[#0F172A]">
                My Earnings
              </span>
            </button>
          </div>
        </div>

        {/* Delivery Impact */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
              <Leaf className="h-4 w-4 text-[#16A34A]" />
              Delivery Impact
            </h3>

            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
                  <TreePine className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-[#0F172A]">
                    {kpis.wasteDivertedTons.toFixed(1)} t{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      Food Saved
                    </span>
                  </p>
                  <p className="text-xs font-bold text-[#15803D]">
                    {kpis.ghgPreventedTons.toFixed(1)} t{" "}
                    <span className="font-semibold text-slate-500">
                      CO₂e Prevented
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0284C7]">
                  <Droplets className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-[#0F172A]">
                    {kpis.totalWaterSavedLiters.toLocaleString()} L
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    Water Saved
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveSection("impact")}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#14532D] py-2.5 text-xs font-extrabold text-white hover:bg-[#0F3D24]"
          >
            <span>View Impact Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* USSD Keypad + Cold-Chain Checklist + Return Backhaul */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Offline USSD Keypad */}
        <div
          id="driver-ussd-dialer"
          className="rounded-2xl border border-slate-200 bg-[#0F1E36] p-5 text-white shadow-sm xl:col-span-4"
        >
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-extrabold">
              Offline USSD Check-In (*713#)
            </h3>
          </div>
          <p className="mt-1 text-[11px] text-slate-300">
            Tap a stop below or dial manually on weak highway signal.
          </p>

          {activeShipment && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {activeShipment.waypoints.map((wp) => (
                <button
                  key={wp.code}
                  type="button"
                  onClick={() => handleQuickCheckIn(wp.code)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    wp.completed
                      ? "border border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                      : "border border-sky-400/40 bg-sky-500/20 text-sky-200 hover:bg-sky-500/40"
                  }`}
                >
                  {wp.completed ? "✓ " : ""}
                  {wp.code} ({wp.label})
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleDialSubmit} className="mt-3">
            <div className="flex gap-2">
              <input
                value={ussdInput}
                onChange={(e) => setUssdInput(e.target.value)}
                className="flex-1 rounded-xl border border-white/20 bg-white/10 px-3 py-2 font-mono text-sm font-bold text-emerald-300 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setUssdInput((s) => s.slice(0, -1))}
                className="rounded-xl bg-white/10 px-3 text-slate-200 hover:bg-white/20"
                aria-label="Backspace"
              >
                <Delete className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {keypadKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setUssdInput((s) => s + k)}
                  className="rounded-lg bg-white/10 py-2 text-sm font-bold hover:bg-white/20"
                >
                  {k}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="mt-2.5 w-full rounded-xl bg-[#10B981] py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              Send USSD Waypoint Ping
            </button>
          </form>

          {ussdFeedback && (
            <p
              className={`mt-2.5 rounded-lg px-3 py-2 font-mono text-[11px] ${
                ussdFeedback.ok
                  ? "bg-emerald-500/20 text-emerald-200"
                  : "bg-rose-500/20 text-rose-200"
              }`}
            >
              {ussdFeedback.message}
            </p>
          )}
        </div>

        {/* Cold-Chain Checklist + Return Backhaul */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:col-span-8">
          <div
            id="driver-cold-chain"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h3 className="text-sm font-extrabold text-[#0F1E36]">
              Cold-Chain &amp; Ventilated Cargo Manifest
            </h3>
            <p className="text-xs text-slate-500">
              {activeShipment
                ? `${activeShipment.cargoTitle} • ${activeShipment.cargoWeightKg} kg`
                : "Pre-trip ventilated crate safety checks"}
            </p>
            <div className="mt-3 space-y-2">
              {[
                [
                  tempChecked,
                  setTempChecked,
                  "Solar micro-cool bay temp verified (12°C – 14°C)",
                ],
                [
                  ventsChecked,
                  setVentsChecked,
                  "Stackable crate side vents unobstructed",
                ],
                [
                  cratedSecured,
                  setCratedSecured,
                  "Load strapped against highway vibration bruising",
                ],
              ].map(([checked, setter, label]) => (
                <button
                  key={label as string}
                  type="button"
                  onClick={() =>
                    (setter as (fn: (v: boolean) => boolean) => void)((v) => !v)
                  }
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-xs font-semibold ${
                    checked
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                      : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      checked ? "text-emerald-600" : "text-slate-300"
                    }`}
                  />
                  <span>{label as string}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-[#15803D]" />
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1E36]">
                  Return Trip Backhaul Earnings (Accra &rarr; Tamale)
                </h3>
                <p className="text-xs text-slate-500">
                  Avoid empty northbound runs — haul pooled ventilated crates.
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-2.5">
              {state.backhaulLoads.map((bh) => (
                <div
                  key={bh.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{bh.route}</p>
                    <p className="text-[11px] text-slate-500">
                      {bh.departureWindow} &bull; {bh.cratesReserved}/
                      {bh.crateCapacity} crates reserved
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => reserveBackhaul(bh.id, 10)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#14532D] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#0F3D24]"
                  >
                    Accept +10
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
