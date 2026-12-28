"use client";

import { useState } from "react";
import {
  Navigation,
  Radio,
  ShieldAlert,
  Gauge,
  ThermometerSnowflake,
  Clock,
  CheckCircle2,
  Truck,
  ArrowUpRight,
  Delete,
  MapPin,
  Package,
  Banknote,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";

export function DriverWorkspace() {
  const {
    state,
    activeShipment,
    advanceShipment,
    midRouteDivertShipment,
    submitUssdCheckIn,
    reserveBackhaul,
    availableDriverDeliveries,
    acceptDelivery,
  } = useAgriDev();

  const [ussdInput, setUssdInput] = useState("*713*AG-482*NKW#");
  const [ussdFeedback, setUssdFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [tempChecked, setTempChecked] = useState(true);
  const [ventsChecked, setVentsChecked] = useState(true);
  const [cratedSecured, setCratedSecured] = useState(true);

  const availableDeliveries = (
    <div className="rounded-2xl border border-sky-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-sky-600">Open driver jobs</p>
          <h2 className="mt-1 text-xl font-extrabold text-[#0F1E36]">Deliveries you can accept</h2>
          <p className="mt-1 text-sm text-slate-600">Choose an available load and it will be assigned to your driver account.</p>
        </div>
        <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
          {availableDriverDeliveries.length} available
        </span>
      </div>

      {availableDriverDeliveries.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
          No open deliveries right now. Check back soon.
        </div>
      ) : (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {availableDriverDeliveries.map((delivery) => (
            <div key={delivery.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-extrabold text-sky-700">{delivery.trackingCode}</p>
                  <h3 className="mt-1 text-sm font-extrabold text-slate-900">{delivery.cargoTitle}</h3>
                </div>
                <span className="rounded-md bg-emerald-100 px-2 py-1 text-[10px] font-extrabold uppercase text-emerald-700">Open</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                <span><MapPin className="mr-1 inline h-3.5 w-3.5 text-sky-600" />{delivery.originName} → {delivery.destinationName}</span>
                <span><Package className="mr-1 inline h-3.5 w-3.5 text-sky-600" />{delivery.cargoWeightKg.toLocaleString()} kg · {delivery.mode}</span>
                <span>{delivery.pickupWindow ?? "Pickup window flexible"}</span>
                <span><Banknote className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />GH₵{delivery.driverPayoutGhs?.toLocaleString() ?? "—"} payout</span>
              </div>
              <button type="button" onClick={() => acceptDelivery(delivery.id)} className="mt-4 w-full rounded-xl bg-[#0284C7] py-2.5 text-xs font-extrabold text-white hover:bg-sky-700">
                Accept delivery
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (!activeShipment) {
    return (
      <div className="space-y-4">
        {availableDeliveries}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Truck className="h-10 w-10 text-sky-600" />
          <h2 className="mt-4 text-xl font-extrabold text-[#0F1E36]">No delivery assigned yet</h2>
          <p className="mt-2 text-sm text-slate-600">Your driver account is active. You can remain Online / Idle for your private standby location, or choose Offline / Hidden.</p>
        </div>
        <LiveShipmentMap compact />
      </div>
    );
  }

  const nextWp =
    activeShipment.waypoints.find((w) => !w.completed) ??
    activeShipment.waypoints[activeShipment.waypoints.length - 1];

  const handleQuickCheckIn = (code: string) => {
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
      {availableDeliveries}
      {/* Driver Cab HUD Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#0F1E36] via-[#0369A1] to-[#0284C7] p-4 text-white shadow-sm sm:gap-4 sm:p-5">
        <div className="flex items-center gap-3 sm:gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 sm:h-12 sm:w-12">
            <Navigation className="h-5 w-5 text-white sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-200">
                Driver Cab HUD · Live
              </span>
              <span className="font-mono text-xs font-bold text-sky-200">
                {activeShipment.trackingCode}
              </span>
            </div>
            <h2 className="mt-0.5 text-lg font-extrabold tracking-tight sm:text-xl">
              Kofi Asante — Isuzu Cold-Box (GW-4821-24)
            </h2>
            <p className="text-xs text-sky-100">
              {activeShipment.currentSegment} &rarr; Next Stop:{" "}
              <strong>{nextWp?.label}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => advanceShipment(activeShipment.id, 1.5)}
            className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0369A1] hover:bg-sky-50"
          >
            Advance Route (+1.5h)
          </button>
          <button
            type="button"
            onClick={() => midRouteDivertShipment(activeShipment.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <ShieldAlert className="h-4 w-4" />
            Rescue Divert
          </button>
        </div>
      </div>

      {/* 4 Big Driver Telemetry Gauges */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        <div className="rounded-2xl border border-sky-200 bg-white p-3 shadow-xs sm:p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 sm:text-xs">
            <Gauge className="h-3.5 w-3.5 shrink-0 text-[#0284C7] sm:h-4 sm:w-4" />
            <span className="truncate">Live Speed</span>
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F1E36] sm:text-3xl">
            {activeShipment.speedKmh}{" "}
            <span className="text-xs font-semibold text-slate-400 sm:text-sm">km/h</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 sm:text-xs">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#1D56D8] sm:h-4 sm:w-4" />
            <span className="truncate">ETA to Doorstep</span>
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1D56D8] sm:text-3xl">
            {activeShipment.etaHours}h
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-xs sm:p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 sm:text-xs">
            <ThermometerSnowflake className="h-3.5 w-3.5 shrink-0 text-emerald-600 sm:h-4 sm:w-4" />
            <span className="truncate">Cargo Shelf Life</span>
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700 sm:text-3xl">
            {activeShipment.remainingShelfLifeHours}h
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
          <p className="truncate text-[11px] font-semibold text-slate-500 sm:text-xs">Destination Pin</p>
          <p className="mt-1 truncate font-mono text-lg font-extrabold text-slate-900 sm:text-2xl">
            {activeShipment.destinationPostalCode}
          </p>
          <p className="truncate text-[10px] text-slate-500">
            {activeShipment.landmarkNote}
          </p>
        </div>
      </div>

      {/* Main Split: Live Map + Touchscreen USSD Keypad */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <LiveShipmentMap compact />
        </div>

        {/* Driver Feature-Phone USSD Keypad */}
        <div className="rounded-2xl border border-slate-200 bg-[#0F1E36] p-5 text-white shadow-sm xl:col-span-4">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-extrabold">
              Offline USSD Check-In (*713#)
            </h3>
          </div>
          <p className="mt-1 text-[11px] text-slate-300">
            Tap a stop below or dial manually on weak highway signal.
          </p>

          {/* One-Tap Waypoint Check-In Pills */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {activeShipment.waypoints.map((wp) => (
              <button
                key={wp.code}
                type="button"
                onClick={() => handleQuickCheckIn(wp.code)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  wp.completed
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-sky-500/20 text-sky-200 border border-sky-400/40 hover:bg-sky-500/40"
                }`}
              >
                {wp.completed ? "✓ " : ""}
                {wp.code} ({wp.label})
              </button>
            ))}
          </div>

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
      </div>

      {/* Bottom Row: Cargo Checklist + Empty Crate Return Backhaul */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-[#0F1E36]">
            Cold-Chain & Ventilated Cargo Manifest
          </h3>
          <p className="text-xs text-slate-500">
            {activeShipment.cargoTitle} &bull; {activeShipment.cargoWeightKg} kg
          </p>
          <div className="mt-3 space-y-2">
            {[
              [tempChecked, setTempChecked, "Solar micro-cool bay temp verified (12°C – 14°C)"],
              [ventsChecked, setVentsChecked, "Stackable crate side vents unobstructed"],
              [cratedSecured, setCratedSecured, "Load strapped against highway vibration bruising"],
            ].map(([checked, setter, label]) => (
              <button
                key={label as string}
                type="button"
                onClick={() => (setter as (fn: (v: boolean) => boolean) => void)((v) => !v)}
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
            <Truck className="h-5 w-5 text-[#0284C7]" />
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
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0284C7] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-700"
                >
                  Accept +10
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
