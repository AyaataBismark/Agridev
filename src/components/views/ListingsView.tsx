"use client";

import { useMemo, useState } from "react";
import {
  Clock,
  Plus,
  Volume2,
  Recycle,
  ShieldCheck,
  Split,
  X,
  Zap,
  Thermometer,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import {
  CROP_FAO_FACTORS,
  computePerishability,
  formatHoursLabel,
  speakText,
} from "@/lib/fao";
import { computeArrheniusDecay, matchFlashBids } from "@/lib/advancedEngine";
import { CropMiniBadge } from "@/components/Artwork";
import type { CropKey, ProduceGrade } from "@/types/agridev";

export function ListingsView() {
  const {
    state,
    advanceClock,
    buyRescueDeal,
    acceptFlashBid,
    splitHarvestBatch,
    divertToCircular,
    addListing,
    toggleExportSplit,
  } = useAgriDev();

  const [gradeFilter, setGradeFilter] = useState<"ALL" | ProduceGrade>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "rescue_tier" | "fresh" | "done"
  >("ALL");
  const [showAddForm, setShowAddForm] = useState(false);
  const [splitTargetId, setSplitTargetId] = useState<string | null>(null);
  const [exportPct, setExportPct] = useState(50);
  const [rescuePct, setRescuePct] = useState(30);
  const [processPct, setProcessPct] = useState(20);

  const [cropKey, setCropKey] = useState<CropKey>("tomatoes");
  const [grade, setGrade] = useState<ProduceGrade>("Grade-B");
  const [marketLocation, setMarketLocation] = useState("Madina Market");
  const [originRegion, setOriginRegion] = useState("Northern (Tamale)");
  const [farmerName, setFarmerName] = useState("Abiba Sulemana");
  const [weightKg, setWeightKg] = useState(120);
  const [crateCount, setCrateCount] = useState(6);
  const [basePriceGhs, setBasePriceGhs] = useState(680);
  const [ghanaPostGps, setGhanaPostGps] = useState("GM-045-8921");

  const filtered = useMemo(() => {
    return state.listings.filter((item) => {
      if (gradeFilter !== "ALL" && item.grade !== gradeFilter) return false;
      const snap = computePerishability(item, state.clockOffsetHours);
      const isDone =
        item.status === "rescued" ||
        item.status === "diverted" ||
        item.status === "sold";
      if (statusFilter === "done" && !isDone) return false;
      if (statusFilter === "rescue_tier" && (isDone || !snap.isRescueTier)) {
        return false;
      }
      if (statusFilter === "fresh" && (isDone || snap.isRescueTier)) {
        return false;
      }
      return true;
    });
  }, [state.listings, state.clockOffsetHours, gradeFilter, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const factor = CROP_FAO_FACTORS[cropKey];
    addListing({
      cropName: `${factor.label} (${grade})`,
      cropKey,
      grade,
      marketLocation,
      originRegion,
      farmerName,
      weightKg: Number(weightKg) || 100,
      crateCount: Number(crateCount) || 5,
      basePriceGhs: Number(basePriceGhs) || 500,
      shelfLifeTotalHours: factor.defaultShelfLifeHours,
      ghanaPostGps: ghanaPostGps.trim().toUpperCase() || "GM-045-8921",
    });
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F1E36]">
            Perishability Countdown & Rescue-Price Exchange
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Batches crossing <strong>70% elapsed shelf life</strong> automatically
            drop <strong>-30%</strong> into Rescue Tier. Sim clock: +{state.clockOffsetHours}h.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => advanceClock(4)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            <Clock className="h-3.5 w-3.5" />
            Advance Clock (+4h)
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D56D8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Produce Batch
          </button>
        </div>
      </div>

      {/* Add Batch Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F1E36]">
              Log New Produce Batch (Offline-Safe)
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold text-slate-700">
              Crop
              <select
                value={cropKey}
                onChange={(e) => setCropKey(e.target.value as CropKey)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                {Object.entries(CROP_FAO_FACTORS).map(([key, val]) => (
                  <option key={key} value={key}>
                    {val.label} ({val.defaultShelfLifeHours}h shelf)
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Grade
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as ProduceGrade)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="Grade-A">Grade-A (Long-haul / Export)</option>
                <option value="Grade-B">Grade-B (Local Rescue Eligible)</option>
                <option value="Grade-C">Grade-C (BSF / Compost Diversion)</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Market Location
              <input
                value={marketLocation}
                onChange={(e) => setMarketLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Origin Region
              <input
                value={originRegion}
                onChange={(e) => setOriginRegion(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Farmer / Trader Name
              <input
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Weight (kg)
              <input
                type="number"
                min={10}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Crates & Base Price (GH₵)
              <div className="mt-1 flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={crateCount}
                  onChange={(e) => setCrateCount(Number(e.target.value))}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-2 text-xs"
                />
                <input
                  type="number"
                  min={10}
                  value={basePriceGhs}
                  onChange={(e) => setBasePriceGhs(Number(e.target.value))}
                  className="flex-1 rounded-lg border border-slate-300 px-2 py-2 text-xs"
                />
              </div>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              GhanaPostGPS
              <input
                value={ghanaPostGps}
                onChange={(e) => setGhanaPostGps(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-xs"
              />
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#059669] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Save Batch {state.isOfflineMode ? "(Queue Offline)" : ""}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(["ALL", "Grade-A", "Grade-B", "Grade-C"] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGradeFilter(g)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              gradeFilter === g
                ? "border-[#1D56D8] bg-[#1D56D8] text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {g === "ALL" ? "All Grades" : g}
          </button>
        ))}
        <span className="mx-1 text-slate-300">|</span>
        {(
          [
            ["ALL", "All Statuses"],
            ["rescue_tier", "Rescue Tier (-30%)"],
            ["fresh", "Fresh"],
            ["done", "Claimed / Diverted"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setStatusFilter(val)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              statusFilter === val
                ? "border-[#0F1E36] bg-[#0F1E36] text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => {
          const snap = computePerishability(item, state.clockOffsetHours);
          const decay = computeArrheniusDecay({
            baseShelfLifeHours: item.shelfLifeTotalHours,
            elapsedHours: snap.elapsedHours,
            transitDurationHours: 2.5,
            avgTempC: item.avgTempC ?? 24,
            delayHours: 0,
            excursionCount: item.excursionCount ?? 0,
          });
          const flashOffer = matchFlashBids(
            item.cropKey,
            item.weightKg,
            item.basePriceGhs
          )[0];
          const isDone =
            item.status === "rescued" ||
            item.status === "diverted" ||
            item.status === "sold";
          return (
            <div
              key={item.id}
              className={`flex flex-col rounded-2xl border bg-white p-4 shadow-xs transition-all ${
                isDone
                  ? "border-slate-200 opacity-75"
                  : snap.isRescueTier
                    ? "border-amber-300 ring-1 ring-amber-100"
                    : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CropMiniBadge cropKey={item.cropKey} />
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {item.batchCode}
                    </span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        item.grade === "Grade-A"
                          ? "bg-emerald-50 text-emerald-700"
                          : item.grade === "Grade-B"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {item.grade}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-extrabold text-slate-900">
                    {item.cropName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {item.marketLocation} &bull; {item.farmerName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `${item.cropName}, ${item.weightKg} kilograms at ${item.marketLocation}. ` +
                        `Price ${snap.effectivePriceGhs} Ghana cedis. ` +
                        `${formatHoursLabel(snap.remainingHours)} shelf life left.`
                    )
                  }
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  title="Read price and shelf-life aloud"
                  aria-label="Read listing aloud"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Price & Volume */}
              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="whitespace-nowrap text-lg font-extrabold text-[#0F1E36]">
                    GH₵{snap.effectivePriceGhs.toFixed(0)}
                  </span>
                  {snap.discountAppliedPct > 0 && (
                    <>
                      <span className="whitespace-nowrap text-xs text-slate-400 line-through">
                        GH₵{item.basePriceGhs}
                      </span>
                      <span className="whitespace-nowrap rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                        -{snap.discountAppliedPct}%
                      </span>
                    </>
                  )}
                </div>
                <span className="whitespace-nowrap text-xs font-semibold text-slate-600">
                  {item.weightKg} kg ({item.crateCount} crates)
                </span>
              </div>

              {/* Shelf Life Progress Bar (Arrhenius thermal decay) */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      decay.riskBand === "CRITICAL" || decay.riskBand === "RESCUE"
                        ? "text-amber-700"
                        : "text-emerald-700"
                    }`}
                  >
                    <Thermometer className="h-3 w-3" />
                    Arrhenius {decay.thermalMultiplier}x ({decay.riskBand})
                  </span>
                  <span className="text-slate-600">
                    {formatHoursLabel(decay.remainingHours)} left
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      decay.elapsedPct >= 85
                        ? "bg-rose-500"
                        : decay.elapsedPct >= 70
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(100, decay.elapsedPct)}%` }}
                  />
                </div>
              </div>

              {/* Pre-Spoilage Flash-Bid Match (#2) */}
              {flashOffer && !isDone && (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-[11px]">
                  <span className="truncate font-semibold text-[#0F1E36]">
                    <Zap className="mr-1 inline h-3 w-3 text-[#1D56D8]" />
                    {flashOffer.buyerName}: <strong>GH₵{flashOffer.totalGhs.toFixed(0)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      acceptFlashBid(
                        item.id,
                        flashOffer,
                        flashOffer.matchedKg,
                        flashOffer.totalGhs
                      )
                    }
                    className="shrink-0 rounded bg-[#1D56D8] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-blue-700"
                  >
                    Flash-Bid
                  </button>
                </div>
              )}

              {/* Grade-Split Batching (#4) & Export-Reject Split */}
              {!isDone && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSplitTargetId((cur) => (cur === item.id ? null : item.id))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Split className="h-3 w-3 text-[#1D56D8]" />
                    Grade-Split Batch
                  </button>
                  {item.grade === "Grade-A" && (
                    <button
                      type="button"
                      onClick={() => toggleExportSplit(item.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                        item.exportRejectSplit
                          ? "border-blue-300 bg-blue-50 text-[#1D56D8]"
                          : "border-slate-200 bg-slate-50 text-slate-600"
                      }`}
                    >
                      {item.exportRejectSplit ? "Export Split: ON" : "Export Split"}
                    </button>
                  )}
                </div>
              )}

              {splitTargetId === item.id && !isDone && (
                <div className="mt-2 rounded-xl border border-blue-200 bg-blue-50/50 p-2.5 text-[11px]">
                  <p className="font-bold text-[#0F1E36]">
                    Split {item.batchCode} ({item.weightKg} kg)
                  </p>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    <label>
                      Export %
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={exportPct}
                        onChange={(e) => setExportPct(Number(e.target.value))}
                        className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1"
                      />
                    </label>
                    <label>
                      Rescue %
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={rescuePct}
                        onChange={(e) => setRescuePct(Number(e.target.value))}
                        className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1"
                      />
                    </label>
                    <label>
                      Process %
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={processPct}
                        onChange={(e) => setProcessPct(Number(e.target.value))}
                        className="mt-0.5 w-full rounded border border-slate-300 bg-white px-1.5 py-1"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      splitHarvestBatch(item.id, { exportPct, rescuePct, processPct });
                      setSplitTargetId(null);
                    }}
                    className="mt-2 w-full rounded-lg bg-[#1D56D8] py-1.5 text-[11px] font-bold text-white"
                  >
                    Create Split Lots
                  </button>
                </div>
              )}

              {/* Actions */}
              <div className="mt-4 flex items-center gap-2 pt-2 border-t border-slate-100">
                {isDone ? (
                  <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-50 py-2 text-xs font-bold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {item.status === "diverted"
                      ? "Diverted to BSF / Compost"
                      : "Rescued & Ledger Logged"}
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => buyRescueDeal(item.id)}
                      className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold text-white ${
                        snap.isRescueTier
                          ? "bg-[#F59E0B] hover:bg-amber-600"
                          : "bg-[#1D56D8] hover:bg-blue-700"
                      }`}
                    >
                      {snap.isRescueTier ? "Claim Rescue (-30%)" : "Reserve Batch"}
                    </button>
                    <button
                      type="button"
                      onClick={() => divertToCircular(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                      title="Divert to BSF / Compost (+50 pts)"
                    >
                      <Recycle className="h-3.5 w-3.5" />
                      BSF
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
