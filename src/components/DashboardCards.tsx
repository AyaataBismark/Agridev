"use client";

import { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection } from "geojson";
import worldAtlas from "world-atlas/countries-110m.json";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  Volume2,
  Download,
  Star,
  Truck,
  Ship,
  Plane,
  Leaf,
  Clock,
  ArrowRight,
  CheckCircle2,
  Zap,
  BookOpen,
  Thermometer,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import {
  computePerishability,
  downloadTextFile,
  formatHoursLabel,
  speakText,
} from "@/lib/fao";
import {
  FACTOR_VERSION,
  computeArrheniusDecay,
  computeReceiptHashSync,
  matchFlashBids,
} from "@/lib/advancedEngine";
import {
  CircularSproutArtwork,
  TomatoesArtwork,
  WoodenCrateArtwork,
} from "@/components/Artwork";
import type { TransportMode } from "@/types/agridev";

const WORLD_GEO = feature(
  worldAtlas as unknown as Topology<{ countries: GeometryCollection }>,
  (worldAtlas as unknown as Topology<{ countries: GeometryCollection }>).objects
    .countries
) as unknown as FeatureCollection;

export function RescuePriceAlertCard() {
  const {
    state,
    primaryRescueListing,
    buyRescueDeal,
    acceptFlashBid,
    setActiveSection,
  } = useAgriDev();
  const [doorstepPin, setDoorstepPin] = useState("GM-045-8921");

  if (!primaryRescueListing) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs">
        <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
        <p className="mt-2 text-sm font-bold text-slate-900">
          All Rescue Lots Claimed
        </p>
        <button
          type="button"
          onClick={() => setActiveSection("listings")}
          className="mt-3 rounded-lg bg-[#1D56D8] px-3 py-1.5 text-xs font-semibold text-white"
        >
          View Listings
        </button>
      </div>
    );
  }

  const snap = computePerishability(primaryRescueListing, state.clockOffsetHours);
  const decay = computeArrheniusDecay({
    baseShelfLifeHours: primaryRescueListing.shelfLifeTotalHours,
    elapsedHours: snap.elapsedHours,
    transitDurationHours: 2.5,
    avgTempC: primaryRescueListing.avgTempC ?? 25,
    delayHours: 0,
    excursionCount: primaryRescueListing.excursionCount ?? 0,
  });
  const topFlashBid = matchFlashBids(
    primaryRescueListing.cropKey,
    primaryRescueListing.weightKg,
    primaryRescueListing.basePriceGhs
  )[0];
  const alreadyClaimed =
    primaryRescueListing.status === "rescued" ||
    primaryRescueListing.status === "diverted";

  const handleSpeak = () => {
    speakText(
      `Rescue alert: ${primaryRescueListing.cropName}, ${primaryRescueListing.weightKg} kilograms at ${primaryRescueListing.marketLocation}. ` +
        `${snap.discountAppliedPct} percent off, now ${snap.effectivePriceGhs} Ghana cedis. ` +
        `Arrhenius thermal decay leaves ${formatHoursLabel(decay.remainingHours)}.`
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Bold Amber Header */}
      <div className="flex items-center justify-between bg-[#F59E0B] px-4 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <h3 className="text-sm font-bold">Rescue Price Alert</h3>
        </div>
        <button
          type="button"
          onClick={handleSpeak}
          className="rounded-lg bg-white/20 p-1.5 text-white hover:bg-white/30"
          title="Read price and timer aloud (Web Speech API)"
          aria-label="Read rescue alert aloud"
        >
          <Volume2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-amber-50/70 p-1">
            <TomatoesArtwork className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                -{snap.discountAppliedPct || 30}%
              </span>
              <span className="truncate text-[11px] font-medium text-slate-500">
                {primaryRescueListing.marketLocation}
              </span>
            </div>
            <h4 className="mt-1 truncate text-sm font-extrabold text-slate-900">
              {primaryRescueListing.cropName}
            </h4>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-lg font-extrabold text-[#B45309]">
                GH₵{snap.effectivePriceGhs.toFixed(0)}
              </span>
              <span className="text-xs text-slate-400 line-through">
                GH₵{primaryRescueListing.basePriceGhs}
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                {primaryRescueListing.weightKg} kg
              </span>
            </div>
          </div>
        </div>

        {/* Shelf-life Countdown Bar (Arrhenius thermal decay) */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 text-amber-700">
              <Thermometer className="h-3 w-3" />
              Arrhenius {decay.thermalMultiplier}x ({decay.riskBand})
            </span>
            <span className="text-slate-600">
              {formatHoursLabel(decay.remainingHours)} left
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all"
              style={{ width: `${Math.min(100, decay.elapsedPct)}%` }}
            />
          </div>
        </div>

        {/* Pre-Spoilage Flash-Bid Match (#2) */}
        {topFlashBid && !alreadyClaimed && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-[10px]">
            <span className="truncate font-semibold text-[#0F1E36]">
              <Zap className="mr-1 inline h-3 w-3 text-[#1D56D8]" />
              {topFlashBid.buyerName}: <strong>GH₵{topFlashBid.totalGhs.toFixed(0)}</strong>
            </span>
            <button
              type="button"
              onClick={() =>
                acceptFlashBid(
                  primaryRescueListing.id,
                  topFlashBid,
                  topFlashBid.matchedKg,
                  topFlashBid.totalGhs
                )
              }
              className="shrink-0 rounded bg-[#1D56D8] px-2 py-0.5 font-bold text-white hover:bg-blue-700"
            >
              Flash-Bid
            </button>
          </div>
        )}

        {/* Doorstep Pin Input */}
        <div className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={doorstepPin}
            onChange={(e) => setDoorstepPin(e.target.value)}
            placeholder="GhanaPostGPS e.g. GM-045-8921"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-800 focus:border-amber-400 focus:bg-white focus:outline-none"
            aria-label="Doorstep GhanaPostGPS pin"
          />
          <button
            type="button"
            disabled={alreadyClaimed}
            onClick={() => buyRescueDeal(primaryRescueListing.id, doorstepPin)}
            className="shrink-0 rounded-lg bg-[#F59E0B] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-amber-600 disabled:bg-emerald-600"
          >
            {alreadyClaimed ? "Claimed" : "Buy Rescue Deal"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ClimateReceiptCard() {
  const { state, kpis, setMethodologyOpen } = useAgriDev();
  const latest = state.impactLedger[0];
  const batchId = latest?.batchId ?? "AG-B101";
  const custodyCount = latest?.custodyCount ?? 3;
  const factorVer = latest?.factorVersion ?? FACTOR_VERSION;
  const receiptHash =
    latest?.receiptHash ??
    computeReceiptHashSync(
      `${latest?.receiptCode ?? "AGD"}|${batchId}|${latest?.foodDivertedKg ?? 0}|${factorVer}`
    );

  const qrPayload = latest
    ? `AGRIDEV|${latest.receiptCode}|BATCH:${batchId}|CUSTODY:${custodyCount}|${factorVer}|${receiptHash}`
    : "AGRIDEV|VERIFIED";

  const handleDownload = () => {
    const body = [
      "==============================================",
      "   AGRIDEV LINEAGE-BACKED CLIMATE RECEIPT",
      "   Earth Prize 2027 Environmental Ledger",
      "==============================================",
      `Receipt Code:       ${latest?.receiptCode ?? "AGD-2026-0000"}`,
      `Lineage Batch ID:   ${batchId}`,
      `Custody Events:     ${custodyCount} verified handoffs`,
      `Factor Version:     ${factorVer}`,
      `Receipt Hash:       ${receiptHash}`,
      `Timestamp:          ${latest ? new Date(latest.timestamp).toUTCString() : new Date().toUTCString()}`,
      `Recorded By Role:   ${latest?.recordedByRole ?? state.userRole}`,
      `Batch / Event:      ${latest?.cropName ?? "Cumulative Impact"}`,
      `Destination:        ${latest?.destination ?? "Greater Accra"}`,
      "----------------------------------------------",
      `Food Saved:         ${latest?.foodDivertedKg ?? 0} kg (Total: ${kpis.wasteDivertedTons} t)`,
      `Methane Prevented:  ${latest?.co2ePreventedKg ?? 0} kg CO2e (Total: ${kpis.ghgPreventedTons} t)`,
      `Water Saved:        ${(latest?.waterSavedLiters ?? 0).toLocaleString()} L`,
      `Revenue Protected:  GHS ${(latest?.revenueProtectedGhs ?? 0).toLocaleString()}`,
      "----------------------------------------------",
      "QR Verification String:",
      qrPayload,
      "==============================================",
    ].join("\n");

    downloadTextFile(
      `${latest?.receiptCode ?? "AGRIDEV-Climate-Receipt"}.txt`,
      body
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Emerald Green Header */}
      <div className="flex items-center justify-between bg-[#059669] px-4 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <Leaf className="h-4 w-4 shrink-0" />
          <h3 className="text-sm font-bold">Climate Receipt</h3>
        </div>
        <span className="rounded-md bg-white/20 px-1.5 py-0.5 font-mono text-[10px] font-bold">
          {latest?.receiptCode ?? "VERIFIED"}
        </span>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-3.5">
          {/* Real Scannable QR Code */}
          <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
            <QRCodeSVG
              value={qrPayload}
              size={84}
              level="M"
              fgColor="#0F1E36"
              bgColor="#FFFFFF"
            />
          </div>

          {/* Itemized Metrics */}
          <div className="min-w-0 flex-1 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Food Saved</span>
              <span className="font-extrabold text-emerald-700">
                {latest?.foodDivertedKg ?? 0} kg
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">CO₂e Prevented</span>
              <span className="font-extrabold text-[#0F1E36]">
                {latest?.co2ePreventedKg ?? 0} kg
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Water Saved</span>
              <span className="font-bold text-blue-700">
                {(latest?.waterSavedLiters ?? 0).toLocaleString()} L
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-1">
              <span className="text-slate-500">Trader Rev.</span>
              <span className="font-extrabold text-slate-900">
                GH₵{(latest?.revenueProtectedGhs ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-600">
          <span className="font-mono font-bold text-[#0F1E36]">
            {batchId} &middot; {custodyCount} custody &middot; {factorVer}
          </span>
          <button
            type="button"
            onClick={() => setMethodologyOpen(true)}
            className="inline-flex items-center gap-1 font-bold text-[#1D56D8] hover:underline"
          >
            <BookOpen className="h-3 w-3" />
            Assumptions
          </button>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
        >
          <Download className="h-3.5 w-3.5" />
          Download Receipt (.txt)
        </button>
      </div>
    </div>
  );
}

export function MiniGhanaHeatmapPreview() {
  const { state, setActiveSection } = useAgriDev();

  const { ghanaPath, dots } = useMemo(() => {
    const w = 240;
    const h = 112;
    const proj = geoMercator()
      .center([-1.2, 7.65])
      .scale(1050)
      .translate([w / 2, h / 2]);
    const pg = geoPath().projection(proj);
    const ghanaFeature = WORLD_GEO.features.find((f) => String(f.id) === "288");
    const d = ghanaFeature ? pg(ghanaFeature) || "" : "";
    const pts = state.markets.map((m) => ({
      ...m,
      pt: proj([m.lon, m.lat]),
    }));
    return { ghanaPath: d, dots: pts };
  }, [state.markets]);

  return (
    <button
      type="button"
      onClick={() => setActiveSection("heatmap")}
      className="relative h-[112px] w-full overflow-hidden rounded-xl border border-slate-200 bg-[#EFF6FF] transition-colors hover:border-blue-300"
      title="Open full Regional Market Glut Heatmap"
    >
      <svg viewBox="0 0 240 112" className="h-full w-full">
        {ghanaPath && (
          <path
            d={ghanaPath}
            fill="#E2F4EA"
            stroke="#10B981"
            strokeWidth="1.4"
          />
        )}
        {dots.map((d) =>
          d.pt ? (
            <g
              key={d.id}
              transform={`translate(${d.pt[0].toFixed(2)}, ${d.pt[1].toFixed(2)})`}
            >
              <circle
                r={d.glutLevel === "High" ? 8 : 6}
                fill={
                  d.glutLevel === "High"
                    ? "#EF4444"
                    : d.glutLevel === "Medium"
                      ? "#F59E0B"
                      : "#10B981"
                }
                fillOpacity="0.22"
              />
              <circle
                r={d.glutLevel === "High" ? 4 : 3.2}
                fill={
                  d.glutLevel === "High"
                    ? "#DC2626"
                    : d.glutLevel === "Medium"
                      ? "#D97706"
                      : "#059669"
                }
                stroke="#FFFFFF"
                strokeWidth="1"
              />
            </g>
          ) : null
        )}
      </svg>
      <div className="absolute bottom-1.5 right-2 flex items-center gap-2 rounded-md bg-white/90 px-2 py-0.5 text-[9px] font-bold text-slate-700 shadow-xs">
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> High
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Med
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Low
        </span>
      </div>
    </button>
  );
}

export function BottomOperationalRow() {
  const {
    state,
    kpis,
    divertToCircular,
    joinPool,
    selectedMode,
    setSelectedMode,
    setActiveSection,
  } = useAgriDev();

  const mainPool = state.pools[0];
  const poolPct = mainPool
    ? Math.min(100, Math.round((mainPool.cratesFilled / mainPool.cratesTarget) * 100))
    : 0;

  return (
    <section
      aria-label="Operational Quick Actions"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
    >
      {/* 1. Circular Economy Card */}
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Circular Economy
            </h3>
            <p className="text-xs text-slate-500">Divert to BSF / Compost</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-extrabold text-amber-700">
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
            {kpis.creditBalance} pts
          </span>
        </div>

        <div className="my-2 flex items-center justify-center">
          <CircularSproutArtwork className="h-20 w-24" />
        </div>

        <button
          type="button"
          onClick={() => divertToCircular()}
          className="mt-auto w-full rounded-lg bg-[#059669] px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
        >
          Divert Now (+50 pts)
        </button>
      </div>

      {/* 2. Cooperative Harvest Pool Card */}
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Cooperative Harvest Pool
            </h3>
            <p className="text-xs text-slate-500">
              Pool {mainPool?.cratesTarget ?? 20} crates for pickup
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection("pools")}
            className="text-[#1D56D8] hover:underline"
            title="View all pools"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="my-1.5 flex items-center justify-center">
          <WoodenCrateArtwork className="h-[72px] w-24" />
        </div>

        <div className="mb-2">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-slate-600">
              {mainPool?.cratesFilled ?? 14} / {mainPool?.cratesTarget ?? 20} Crates
            </span>
            <span className="text-[#1D56D8]">{poolPct}%</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1D56D8] transition-all"
              style={{ width: `${poolPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            mainPool && mainPool.cratesFilled < mainPool.cratesTarget
              ? joinPool(mainPool.id, 2)
              : setActiveSection("pools")
          }
          className="mt-auto w-full rounded-lg bg-[#1D56D8] px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700"
        >
          {mainPool && mainPool.cratesFilled < mainPool.cratesTarget
            ? "Join Pool (+2 Crates)"
            : "Create Pool"}
        </button>
      </div>

      {/* 3. Market Glut Heatmap Card */}
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Market Glut Heatmap
            </h3>
            <p className="text-xs text-slate-500">Live Accra & corridor supply</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection("heatmap")}
            className="text-xs font-bold text-[#1D56D8] hover:underline"
          >
            Expand
          </button>
        </div>

        <MiniGhanaHeatmapPreview />

        <p className="mt-2 text-[11px] font-medium text-slate-600">
          High glut in{" "}
          <span className="font-bold text-rose-600">Madina & Agbogbloshie</span> —
          divert surplus to hostels.
        </p>
      </div>

      {/* 4. Multi-Modal Shipping Card */}
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">
            Multi-Modal Shipping
          </h3>
          <p className="text-xs text-slate-500">
            GhanaPostGPS & global doorstep
          </p>
        </div>

        <div className="my-4 grid grid-cols-3 gap-2.5">
          {(["Road", "Sea", "Air"] as TransportMode[]).map((mode) => {
            const Icon = mode === "Sea" ? Ship : mode === "Air" ? Plane : Truck;
            const active = selectedMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setSelectedMode(mode)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-3 transition-all ${
                  active
                    ? "border-[#1D56D8] bg-[#1D56D8] text-white shadow-sm"
                    : "border-blue-200 bg-blue-50/70 text-[#1D56D8] hover:bg-blue-100"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[11px] font-bold">{mode}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setActiveSection("shipments")}
          className="mt-auto w-full rounded-lg bg-[#1D56D8] px-3 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700"
        >
          Create Shipment
        </button>
      </div>
    </section>
  );
}
