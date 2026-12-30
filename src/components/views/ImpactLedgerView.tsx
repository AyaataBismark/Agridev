"use client";

import { useMemo } from "react";
import {
  Download,
  FileJson,
  FileSpreadsheet,
  Leaf,
  Droplets,
  Wallet,
  Cloud,
  BookOpen,
  PackageCheck,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { ClimateReceiptCard } from "@/components/DashboardCards";
import { downloadTextFile } from "@/lib/fao";
import { AGRI_PHOTOS } from "@/lib/agriPhotos";
import { FACTOR_VERSION, computeReceiptHashSync } from "@/lib/advancedEngine";

export function ImpactLedgerView() {
  const { state, kpis, setMethodologyOpen, exportPilotEvidenceBundle } = useAgriDev();

  const categoryTotals = useMemo(() => {
    const groups: Record<string, number> = {
      rescue_deal: 0,
      mid_route_divert: 0,
      grade_c_circular: 0,
      milk_run_bundle: 0,
    };
    state.impactLedger.forEach((e) => {
      groups[e.eventType] = (groups[e.eventType] || 0) + e.co2ePreventedKg;
    });
    const maxVal = Math.max(100, ...Object.values(groups));
    return [
      { label: "Rescue Deals (-30%)", key: "rescue_deal", value: groups.rescue_deal, pct: (groups.rescue_deal / maxVal) * 100, color: "bg-amber-500" },
      { label: "Mid-Route Diversions", key: "mid_route_divert", value: groups.mid_route_divert, pct: (groups.mid_route_divert / maxVal) * 100, color: "bg-[#1D56D8]" },
      { label: "Grade-C BSF / Compost", key: "grade_c_circular", value: groups.grade_c_circular, pct: (groups.grade_c_circular / maxVal) * 100, color: "bg-[#059669]" },
      { label: "Milk-Run Bundles", key: "milk_run_bundle", value: groups.milk_run_bundle, pct: (groups.milk_run_bundle / maxVal) * 100, color: "bg-[#0F1E36]" },
    ];
  }, [state.impactLedger]);

  const exportCsv = () => {
    const header =
      "receipt_code,event_type,crop_name,destination,food_diverted_kg,co2e_prevented_kg,water_saved_liters,revenue_protected_ghs,role,timestamp";
    const rows = state.impactLedger.map((e) =>
      [
        e.receiptCode,
        e.eventType,
        `"${e.cropName}"`,
        `"${e.destination}"`,
        e.foodDivertedKg,
        e.co2ePreventedKg,
        e.waterSavedLiters,
        e.revenueProtectedGhs,
        e.recordedByRole,
        e.timestamp,
      ].join(",")
    );
    downloadTextFile(
      "agridev-impact-ledger.csv",
      [header, ...rows].join("\n"),
      "text/csv;charset=utf-8"
    );
  };

  const exportJson = () => {
    downloadTextFile(
      "agridev-impact-ledger.json",
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          summary: {
            wasteDivertedTons: kpis.wasteDivertedTons,
            ghgPreventedTonsCo2e: kpis.ghgPreventedTons,
            waterSavedLiters: kpis.totalWaterSavedLiters,
            revenueProtectedGhs: kpis.totalRevenueProtectedGhs,
          },
          entries: state.impactLedger,
        },
        null,
        2
      ),
      "application/json;charset=utf-8"
    );
  };

  return (
    <div className="space-y-4">
      {/* Dark-Emerald Financial & Climate Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#071B20] via-[#047A43] to-[#079B50] p-4 text-white shadow-sm sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[38%] bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url('${AGRI_PHOTOS.farmFieldBanner}')` }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[40%] bg-gradient-to-r from-[#047A43] via-[#047A43]/60 to-transparent" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-xl">
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              Income, Receipts &amp; Methane Offset Ledger
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100/90">
              Crop-specific FAO factors tracking food diverted, landfill methane
              prevented, embodied water saved, and farmer income protected.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMethodologyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#A3E635]" />
              Methodology
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#16C76A] px-3 py-1.5 text-xs font-extrabold text-[#071B20] hover:bg-[#A3E635]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
            >
              <FileJson className="h-3.5 w-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={exportPilotEvidenceBundle}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#071B20] px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-black/60"
            >
              <PackageCheck className="h-3.5 w-3.5 text-[#16C76A]" />
              Evidence Bundle
            </button>
          </div>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
          <Leaf className="h-4 w-4 text-emerald-600 sm:h-5 sm:w-5" />
          <p className="mt-1.5 text-[11px] font-semibold text-slate-500 sm:mt-2 sm:text-xs">Total Food Diverted</p>
          <p className="text-lg font-extrabold text-slate-900 sm:text-2xl">{kpis.wasteDivertedTons} t</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
          <Cloud className="h-4 w-4 text-[#0F1E36] sm:h-5 sm:w-5" />
          <p className="mt-1.5 text-[11px] font-semibold text-slate-500 sm:mt-2 sm:text-xs">CO₂e Prevented</p>
          <p className="text-lg font-extrabold text-slate-900 sm:text-2xl">{kpis.ghgPreventedTons} t</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
          <Droplets className="h-4 w-4 text-[#1D56D8] sm:h-5 sm:w-5" />
          <p className="mt-1.5 text-[11px] font-semibold text-slate-500 sm:mt-2 sm:text-xs">Water Saved (Logged)</p>
          <p className="text-lg font-extrabold text-slate-900 sm:text-2xl">
            {kpis.totalWaterSavedLiters.toLocaleString()} L
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
          <Wallet className="h-4 w-4 text-amber-600 sm:h-5 sm:w-5" />
          <p className="mt-1.5 text-[11px] font-semibold text-slate-500 sm:mt-2 sm:text-xs">Revenue Protected</p>
          <p className="text-lg font-extrabold text-slate-900 sm:text-2xl">
            GH₵{kpis.totalRevenueProtectedGhs.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Chart + QR Receipt */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-8">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F1E36]">
              Logged CO₂e Prevented by Interception Channel (kg)
            </h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
              <Download className="h-3 w-3" /> Earth Prize Evidence Pack
            </span>
          </div>
          <div className="mt-4 space-y-3.5">
            {categoryTotals.map((c) => (
              <div key={c.key}>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-700">{c.label}</span>
                  <span className="font-extrabold text-slate-900">
                    {c.value.toFixed(1)} kg CO₂e
                  </span>
                </div>
                <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${c.color}`}
                    style={{ width: `${Math.max(4, c.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="xl:col-span-4">
          <ClimateReceiptCard />
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Receipt & Hash</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Produce & Destination</th>
                <th className="px-4 py-3 text-right">Food (kg)</th>
                <th className="px-4 py-3 text-right">CO₂e (kg)</th>
                <th className="px-4 py-3 text-right">Water (L)</th>
                <th className="px-4 py-3 text-right">Rev. (GH₵)</th>
                <th className="px-4 py-3">Lineage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.impactLedger.map((entry) => {
                const hash =
                  entry.receiptHash ??
                  computeReceiptHashSync(`${entry.receiptCode}|${entry.foodDivertedKg}`);
                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono">
                      <p className="font-bold text-[#1D56D8]">{entry.receiptCode}</p>
                      <p className="text-[10px] text-slate-400">{hash}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold capitalize text-slate-700">
                        {entry.eventType.replaceAll("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{entry.cropName}</p>
                      <p className="text-[11px] text-slate-500">{entry.destination}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">
                      {entry.foodDivertedKg}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#0F1E36]">
                      {entry.co2ePreventedKg}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-blue-700">
                      {entry.waterSavedLiters.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {entry.revenueProtectedGhs.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600">
                      <p className="font-mono font-bold text-slate-800">
                        {entry.batchId ?? "AG-B101"}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {entry.custodyCount ?? 2} custody &middot;{" "}
                        {entry.factorVersion ?? FACTOR_VERSION}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
