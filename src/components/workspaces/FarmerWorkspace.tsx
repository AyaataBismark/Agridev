"use client";

import { useState } from "react";
import {
  Tractor,
  Volume2,
  Plus,
  Recycle,
  Wallet,
  Star,
  Truck,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";
import { CircularSproutArtwork, CropMiniBadge, WoodenCrateArtwork } from "@/components/Artwork";
import {
  CROP_FAO_FACTORS,
  computePerishability,
  formatHoursLabel,
  speakText,
} from "@/lib/fao";
import type { CropKey, ProduceGrade } from "@/types/agridev";

export function FarmerWorkspace() {
  const {
    state,
    kpis,
    addListing,
    divertToCircular,
    joinPool,
    advanceClock,
    setActiveSection,
  } = useAgriDev();

  const [cropKey, setCropKey] = useState<CropKey>("tomatoes");
  const [grade, setGrade] = useState<ProduceGrade>("Grade-B");
  const [crateCount, setCrateCount] = useState(5);
  const [weightKg, setWeightKg] = useState(100);
  const [ghanaPostGps, setGhanaPostGps] = useState("NT-015-9902");
  const [imageUrl, setImageUrl] = useState<string | undefined>();

  const activeLots = state.listings.filter(
    (l) => l.status !== "rescued" && l.status !== "diverted"
  );
  const totalCratesReady = activeLots.reduce((s, l) => s + l.crateCount, 0);
  const myPool = state.pools[0];
  const poolPct = myPool
    ? Math.min(100, Math.round((myPool.cratesFilled / myPool.cratesTarget) * 100))
    : 0;

  const handleQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    const factor = CROP_FAO_FACTORS[cropKey];
    addListing({
      cropName: `${factor.label} (${grade})`,
      cropKey,
      grade,
      marketLocation: "Tamale Central Bay",
      originRegion: "Northern (Tamale)",
      farmerName: "Ama Mensah",
      weightKg,
      crateCount,
      basePriceGhs: Math.round(weightKg * factor.defaultPricePerKgGhs),
      shelfLifeTotalHours: factor.defaultShelfLifeHours,
      ghanaPostGps: ghanaPostGps.toUpperCase() || "NT-015-9902",
      imageUrl,
    });
  };

  const handleVoiceBrief = () => {
    speakText(
      `Welcome Ama. You have ${totalCratesReady} crates ready across ${activeLots.length} lots. ` +
        `Your Circular Credits balance is ${kpis.creditBalance} points. ` +
        `Next pickup truck arrives in 5 hours and 24 minutes. Pool is ${poolPct} percent full.`
    );
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(typeof reader.result === "string" ? reader.result : undefined);
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {/* Emerald Farmer Hero Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#047857] to-[#059669] p-5 text-white shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Tractor className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
              Farmer Farm-Gate Portal
            </p>
            <h2 className="text-xl font-extrabold tracking-tight">
              Good morning, Ama Mensah
            </h2>
            <p className="text-xs text-emerald-100">
              Navrongo–Tamale Growers Co-op &bull; GhanaPostGPS: NT-015-9902
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleVoiceBrief}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
          >
            <Volume2 className="h-4 w-4" />
            Listen Summary
          </button>
          <button
            type="button"
            onClick={() => advanceClock(4)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            <Clock className="h-4 w-4" />
            Simulate +4h
          </button>
        </div>
      </div>

      {/* 4 Farmer KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Crates Ready
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#059669]">
            {totalCratesReady} crates
          </p>
          <p className="text-xs text-slate-500">{activeLots.length} active harvest lots</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Income Protected
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F1E36]">
            GH₵{kpis.totalRevenueProtectedGhs.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500">Via Rescue & BSF sales</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            Circular Credits
          </p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">
            {kpis.creditBalance} pts
          </p>
          <p className="text-xs text-slate-500">Redeem for ventilated crates</p>
        </div>
        <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Truck className="h-3.5 w-3.5 text-[#1D56D8]" />
            Next Truck Pickup
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#1D56D8]">17:30 GMT</p>
          <p className="text-xs text-slate-500">Driver Kofi Asante · #AG-482</p>
        </div>
      </div>

      {/* Main Split: Quick Harvest Log + Pool/BSF on left, Active Harvest Lots on right */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Quick Harvest Logger */}
        <div className="space-y-4 xl:col-span-5">
          <form
            onSubmit={handleQuickLog}
            className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-[#059669]" />
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1E36]">
                  Quick Log Harvest Batch
                </h3>
                <p className="text-[11px] text-slate-500">
                  Works offline — saves locally when signal drops
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="col-span-2 text-xs font-semibold text-slate-700">
                Select Crop
                <select
                  value={cropKey}
                  onChange={(e) => setCropKey(e.target.value as CropKey)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold"
                >
                  {Object.entries(CROP_FAO_FACTORS).map(([key, v]) => (
                    <option key={key} value={key}>
                      {v.label} ({v.defaultShelfLifeHours}h shelf life)
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-semibold text-slate-700">
                Grade
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as ProduceGrade)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold"
                >
                  <option value="Grade-A">Grade-A (Fresh)</option>
                  <option value="Grade-B">Grade-B (Rescue)</option>
                  <option value="Grade-C">Grade-C (BSF)</option>
                </select>
              </label>

              <label className="text-xs font-semibold text-slate-700">
                Crates
                <input
                  type="number"
                  min={1}
                  value={crateCount}
                  onChange={(e) => {
                    const c = Number(e.target.value) || 1;
                    setCrateCount(c);
                    setWeightKg(c * 20);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold"
                />
              </label>

              <label className="text-xs font-semibold text-slate-700">
                Est. Weight (kg)
                <input
                  type="number"
                  min={10}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value) || 10)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold"
                />
              </label>

              <label className="text-xs font-semibold text-slate-700">
                Farm GPS Pin
                <input
                  value={ghanaPostGps}
                  onChange={(e) => setGhanaPostGps(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-xs"
                />
              </label>

              <label className="col-span-2 text-xs font-semibold text-slate-700">
                Product photo (optional)
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                />
                <span className="mt-1 block text-[10px] font-normal text-slate-500">
                  Add a real photo so buyers can recognize your harvest.
                </span>
              </label>
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-[#059669] py-3 text-sm font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              Publish Harvest Batch {state.isOfflineMode ? "(Save Offline)" : ""}
            </button>
          </form>

          {/* Pool & BSF Quick Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-slate-900">
                  Pickup Pool
                </h4>
                <WoodenCrateArtwork className="h-10 w-12" />
              </div>
              <p className="mt-1 text-lg font-extrabold text-[#1D56D8]">
                {myPool?.cratesFilled ?? 14}/{myPool?.cratesTarget ?? 20} crates
              </p>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#1D56D8]"
                  style={{ width: `${poolPct}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => (myPool ? joinPool(myPool.id, 2) : setActiveSection("pools"))}
                className="mt-3 w-full rounded-lg bg-[#1D56D8] py-2 text-xs font-bold text-white hover:bg-blue-700"
              >
                Add +2 Crates
              </button>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-slate-900">
                  Zero-Waste BSF
                </h4>
                <CircularSproutArtwork className="h-10 w-12" />
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Bruised produce? Divert for compost & earn credits.
              </p>
              <button
                type="button"
                onClick={() => divertToCircular()}
                className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#059669] py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Recycle className="h-3.5 w-3.5" />
                Send (+50 pts)
              </button>
            </div>
          </div>
        </div>

        {/* My Harvest Shelf-Life Board */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F1E36]">
                My Harvest Lots & Shelf-Life Countdown
              </h3>
              <p className="text-xs text-slate-500">
                Yellow lots are auto-discounted -30% to protect your revenue
                before spoilage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection("listings")}
              className="text-xs font-bold text-[#059669] hover:underline"
            >
              View All
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {state.listings.slice(0, 5).map((item) => {
              const snap = computePerishability(item, state.clockOffsetHours);
              const done = item.status === "rescued" || item.status === "diverted";
              const discountLabel =
                snap.discountAppliedPct > 0 ? `Rescue -${snap.discountAppliedPct}%` : null;

              const actionNode = done ? (
                <span className="inline-flex min-h-[38px] items-center justify-center rounded-lg bg-emerald-50 px-2.5 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => divertToCircular(item.id)}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 md:min-h-[34px] md:px-2.5 md:text-[11px]"
                >
                  BSF +50
                </button>
              );

              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-3 rounded-xl border p-3.5 md:flex-row md:items-center md:justify-between md:gap-4 ${
                    done
                      ? "border-slate-100 bg-slate-50 opacity-75"
                      : snap.isRescueTier
                        ? "border-amber-300 bg-amber-50/40"
                        : "border-slate-200 bg-white"
                  }`}
                >
                  {/* Left / Primary column: stacks neatly on mobile, fills space on desktop */}
                  <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    {/* Mobile Top Row (Title + weight on left, price right-aligned) */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <CropMiniBadge cropKey={item.cropKey} />
                          <span className="min-w-0 truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                            {item.cropName}
                          </span>
                          <span className="hidden whitespace-nowrap text-[11px] font-medium text-slate-500 md:inline">
                            {item.crateCount} crates &bull; {item.weightKg} kg
                          </span>
                        </div>
                        <p className="mt-1 whitespace-nowrap text-[11px] font-medium text-slate-500 md:hidden">
                          {item.crateCount} crates &bull; {item.weightKg} kg
                        </p>
                      </div>

                      {/* Mobile Price (right-aligned) */}
                      <div className="shrink-0 text-right md:hidden">
                        <p className="whitespace-nowrap text-sm font-extrabold text-[#0F1E36]">
                          GH₵{snap.effectivePriceGhs.toFixed(0)}
                        </p>
                        {discountLabel && (
                          <span className="block whitespace-nowrap text-[10px] font-bold text-amber-700">
                            {discountLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Mobile Bottom Row / Desktop Progress Row */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <div className="h-2 min-w-[64px] flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all ${
                              snap.isRescueTier ? "bg-amber-500" : "bg-emerald-500"
                            }`}
                            style={{ width: `${Math.min(100, snap.elapsedPct)}%` }}
                          />
                        </div>
                        <span className="shrink-0 whitespace-nowrap text-[11px] font-bold text-slate-700">
                          {formatHoursLabel(snap.remainingHours)} left
                        </span>
                      </div>

                      {/* Mobile Action Button */}
                      <div className="shrink-0 md:hidden">{actionNode}</div>
                    </div>
                  </div>

                  {/* Desktop Right Side: Single-row price + button */}
                  <div className="hidden shrink-0 items-center gap-4 md:flex">
                    <div className="shrink-0 text-right">
                      <p className="whitespace-nowrap text-sm font-extrabold text-[#0F1E36]">
                        GH₵{snap.effectivePriceGhs.toFixed(0)}
                      </p>
                      {discountLabel && (
                        <span className="block whitespace-nowrap text-[10px] font-bold text-amber-700">
                          {discountLabel}
                        </span>
                      )}
                    </div>
                    {actionNode}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Map showing approaching Pickup Trucks & Nearby Buyers */}
      <LiveShipmentMap compact />
    </div>
  );
}
