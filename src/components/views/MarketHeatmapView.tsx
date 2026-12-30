"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Volume2, MapPin, AlertTriangle, TrendingUp } from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { speakText } from "@/lib/fao";
import { computeGlutWarning } from "@/lib/advancedEngine";
import { AGRI_PHOTOS } from "@/lib/agriPhotos";

const MarketHeatmapLeaflet = dynamic(
  () =>
    import("@/components/MarketHeatmapLeaflet").then((m) => ({
      default: m.MarketHeatmapLeaflet,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[410px] items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500">
        Loading real Ghana market map...
      </div>
    ),
  }
);

export function MarketHeatmapView() {
  const { state, setActiveSection } = useAgriDev();
  const [selectedId, setSelectedId] = useState(state.markets[0]?.id ?? "");

  const activeMarket =
    state.markets.find((m) => m.id === selectedId) ?? state.markets[0];
  const warning = activeMarket
    ? computeGlutWarning(
        activeMarket.cratesAvailable,
        activeMarket.rescueTierRatioPct
      )
    : null;

  return (
    <div className="space-y-4">
      {/* Dark-Emerald Market Glut Radar Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#071B20] via-[#047A43] to-[#079B50] p-4 text-white shadow-sm sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[36%] bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url('${AGRI_PHOTOS.marketStall}')` }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[38%] bg-gradient-to-r from-[#047A43] via-[#047A43]/60 to-transparent" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-xl">
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              Regional Market Glut Heatmap &amp; Early-Warning Radar
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100/90">
              Compares incoming crate velocity against rescue clearance velocity
              to trigger early-warning alerts before afternoon spoilage.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-full border border-white/20 bg-black/25 px-3.5 py-2 text-xs font-bold text-white">
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> High Glut
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Medium
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#A3E635]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#16C76A]" /> Low
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-7">
          <MarketHeatmapLeaflet
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>

        <div className="space-y-4 xl:col-span-5">
          {activeMarket && warning && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        activeMarket.glutLevel === "High"
                          ? "bg-rose-100 text-rose-700"
                          : activeMarket.glutLevel === "Medium"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {activeMarket.glutLevel} Glut Risk
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        warning.level === "CRITICAL"
                          ? "bg-rose-600 text-white"
                          : warning.level === "WATCH"
                            ? "bg-amber-500 text-white"
                            : "bg-emerald-600 text-white"
                      }`}
                    >
                      EARLY-WARNING: {warning.level}
                    </span>
                  </div>
                  <h3 className="mt-2 flex items-center gap-1.5 text-lg font-extrabold text-[#0F1E36]">
                    <MapPin className="h-4 w-4 text-[#1D56D8]" />
                    {activeMarket.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeMarket.region} Region &bull; Top Crop:{" "}
                    <strong>{activeMarket.topCrop}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `${activeMarket.name}. Early warning ${warning.level}. ` +
                        `${activeMarket.cratesAvailable} crates available, incoming ${warning.incomingVelocityCratesPerHr} per hour, ` +
                        `rescue clearance ${warning.rescueVelocityCratesPerHr} per hour.`
                    )
                  }
                  className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                  title="Read market summary aloud"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-[10px] font-semibold text-slate-500">Crates</p>
                  <p className="text-lg font-extrabold text-slate-900">
                    {activeMarket.cratesAvailable}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-[10px] font-semibold text-slate-500">Incoming/hr</p>
                  <p className="text-lg font-extrabold text-rose-600">
                    +{warning.incomingVelocityCratesPerHr}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <p className="text-[10px] font-semibold text-slate-500">Rescue/hr</p>
                  <p className="text-lg font-extrabold text-emerald-700">
                    -{warning.rescueVelocityCratesPerHr}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl bg-blue-50/70 px-3 py-2 text-[11px] font-semibold text-[#0F1E36]">
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-[#1D56D8]" />
                  Net Glut Pressure: <strong>+{warning.netPressure} crates/hr</strong>
                </span>
                <span>Avg GH₵{activeMarket.avgPricePerCrateGhs}/crate</span>
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p>{activeMarket.suggestedAction}</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveSection("listings")}
                className="mt-3 w-full rounded-lg bg-[#1D56D8] py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                Open Rescue Exchange
              </button>
            </div>
          )}

          <div className="max-h-[220px] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
            {state.markets.map((m) => {
              const w = computeGlutWarning(m.cratesAvailable, m.rescueTierRatioPct);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs ${
                    m.id === activeMarket?.id
                      ? "bg-blue-50 font-bold text-[#1D56D8]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>
                    {m.name}{" "}
                    <span className="text-[10px] text-slate-400">
                      (+{w.netPressure}/hr)
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      w.level === "CRITICAL"
                        ? "bg-rose-100 text-rose-700"
                        : w.level === "WATCH"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {w.level}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
