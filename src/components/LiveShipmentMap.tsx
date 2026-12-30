"use client";

import dynamic from "next/dynamic";
import {
  MapPin,
  Truck,
  Ship,
  Plane,
  AlertTriangle,
  Check,
  Tractor,
  ShoppingBag,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import type { Shipment } from "@/types/agridev";

const StandbySelfLocationMap = dynamic(
  () =>
    import("@/components/StandbySelfLocationMap").then((m) => ({
      default: m.StandbySelfLocationMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] w-full items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500">
        Loading private standby map...
      </div>
    ),
  }
);

const RealisticLeafletMap = dynamic(
  () =>
    import("@/components/RealisticLeafletMap").then((m) => ({
      default: m.RealisticLeafletMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] w-full items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500">
        Loading live street & satellite map...
      </div>
    ),
  }
);

const STAGES = [
  { full: "Farm Gate & Seal", short: "Farm" },
  { full: "Regional Hub", short: "Hub" },
  { full: "Transit", short: "Transit" },
  { full: "Customs / Hub", short: "Customs" },
  { full: "Doorstep Delivery", short: "Doorstep" },
];

export function LiveShipmentMap({
  compact = false,
  shipmentOverride,
}: {
  compact?: boolean;
  shipmentOverride?: Shipment;
}) {
  const {
    state,
    setSelectedMode,
    setSelectedShipmentId,
    userShipments,
    activeShipment,
    midRouteDivertShipment,
  } = useAgriDev();

  const shipment = shipmentOverride || activeShipment;

  if (!shipment) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#E2EAE5] bg-white shadow-xs">
        <div className="flex items-center gap-2.5 bg-gradient-to-r from-[#047A43] to-[#079B50] px-4 py-3 text-white">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
            <MapPin className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold">Standby Location Tracker</h2>
            <p className="text-[11px] text-emerald-100">
              Private — strictly scoped to your account
            </p>
          </div>
        </div>
        <StandbySelfLocationMap
          key={`${state.currentUser?.id ?? state.userRole}`}
          compact={compact}
        />
        <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-2 text-[11px] font-semibold text-slate-600">
          No active delivery, order, bid, or shipment. Your private self-location is shown for standby use; other users&apos; live locations remain hidden.
        </div>
      </div>
    );
  }

  const ownedModes = Array.from(new Set(userShipments.map((s) => s.mode)));
  const atRisk =
    shipment.status === "at_risk" ||
    (shipment.progressPct < 100 &&
      shipment.etaHours > shipment.remainingShelfLifeHours * 0.85);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2EAE5] bg-white shadow-xs">
      {/* Emerald Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#071B20] via-[#047A43] to-[#079B50] px-4 py-3 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
            <MapPin className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-bold">
                Live Shipment & Fleet Tracker
              </h2>
              <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wide">
                {shipment.trackingCode}
              </span>
              <span className="hidden items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold text-emerald-100 sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                GPS Live
              </span>
            </div>
            <p className="truncate text-[11px] text-blue-100">
              {shipment.originName} &rarr; {shipment.destinationName} &bull;{" "}
              {shipment.carbonIntensityKgCo2ePerTkm} kg CO₂e/t·km
            </p>
          </div>
        </div>

        {/* Assigned Delivery Switcher (strictly scoped to userShipments) */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-black/25 p-1">
          {userShipments.map((s) => {
            const Icon = s.mode === "Sea" ? Ship : s.mode === "Air" ? Plane : Truck;
            const active = shipment.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedShipmentId(s.id);
                  setSelectedMode(s.mode);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-white text-[#047A43] shadow-xs"
                    : "text-emerald-100 hover:bg-white/10"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{userShipments.length > ownedModes.length ? s.trackingCode : s.mode}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Real Interactive Street & Satellite Leaflet Map */}
      <RealisticLeafletMap
        compact={compact}
        shipment={shipment}
        mode={shipment.mode}
      />

      {/* Live Ownership-Scoped Presence Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-4 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1D56D8] text-white">
              <Truck className="h-2.5 w-2.5" />
            </span>
            {userShipments.length} Assigned {userShipments.length === 1 ? "Delivery" : "Deliveries"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <Tractor className="h-3.5 w-3.5" />
            Party-Verified Access
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-700">
            <ShoppingBag className="h-3.5 w-3.5" />
            Other Users Hidden
          </span>
        </div>
        <span className="font-mono text-[10px] font-bold text-slate-500">
          Scoped to your account only
        </span>
      </div>

      {/* Risk Warning Guardrail Banner */}
      {atRisk && (
        <div className="flex flex-col items-start justify-between gap-2 border-t border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:px-4 sm:py-2">
          <span className="inline-flex items-start gap-2 font-semibold sm:items-center">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0" />
            <span>
              Shelf-Life Guardrail: Transit ETA ({shipment.etaHours}h) approaches
              remaining cargo shelf life ({shipment.remainingShelfLifeHours}h).
            </span>
          </span>
          <button
            type="button"
            onClick={() => midRouteDivertShipment(shipment.id)}
            className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-600 sm:px-2.5 sm:py-1"
          >
            Divert Now
          </button>
        </div>
      )}

      {/* 5-Step AliExpress/Bolt Horizontal Progress Stepper */}
      <div className="border-t border-slate-100 bg-white px-2.5 py-3 sm:px-4 sm:py-3.5">
        <div className="grid grid-cols-5 gap-1">
          {STAGES.map((stage, idx) => {
            const done =
              idx < shipment.stageIndex || shipment.status === "delivered";
            const current =
              idx === shipment.stageIndex && shipment.status !== "delivered";
            return (
              <div
                key={stage.full}
                className="relative flex flex-col items-center text-center"
              >
                {idx < STAGES.length - 1 && (
                  <div
                    className={`absolute left-1/2 top-3 h-0.5 w-full ${
                      idx < shipment.stageIndex ? "bg-[#079B50]" : "bg-[#E2EAE5]"
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold ${
                    done
                      ? "border-[#079B50] bg-[#079B50] text-white"
                      : current
                        ? "border-[#079B50] bg-emerald-50 text-[#047A43]"
                        : "border-slate-300 bg-white text-slate-400"
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </div>
                <span
                  className={`mt-1.5 text-[10px] font-semibold leading-tight ${
                    done || current ? "text-slate-900" : "text-slate-400"
                  }`}
                >
                  <span className="sm:hidden">{stage.short}</span>
                  <span className="hidden sm:inline">{stage.full}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
