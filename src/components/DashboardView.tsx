"use client";

import {
  RotateCcw,
  Database,
  BookOpen,
  PackageCheck,
  Radio,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { KpiRow } from "@/components/KpiRow";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";
import {
  BottomOperationalRow,
  ClimateReceiptCard,
  RescuePriceAlertCard,
} from "@/components/DashboardCards";

export function DashboardView() {
  const {
    resetDemoState,
    supabaseReady,
    setMethodologyOpen,
    exportPilotEvidenceBundle,
  } = useAgriDev();

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Command Bar: Persistence, Methodology, Evidence Bundle */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-bold text-[#0F1E36]">Command Center</span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            <Database className="h-3 w-3 text-[#1D56D8]" />
            {supabaseReady ? "Supabase Configured" : "Local Zero-Cost Mode"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
            <Radio className="h-3 w-3 text-emerald-600" />
            Real-Time Live
          </span>
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onClick={() => setMethodologyOpen(true)}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#1D56D8]" />
            Methodology
          </button>
          <button
            type="button"
            onClick={exportPilotEvidenceBundle}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#0F1E36] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            <PackageCheck className="h-3.5 w-3.5 text-emerald-400" />
            Evidence Bundle
          </button>
          <button
            type="button"
            onClick={resetDemoState}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            title="Reset workspace"
            aria-label="Reset workspace"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <KpiRow />

      {/* Main 2-Column Asymmetric Split */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <LiveShipmentMap compact />
        </div>
        <div className="flex flex-col gap-4 xl:col-span-4">
          <RescuePriceAlertCard />
          <ClimateReceiptCard />
        </div>
      </div>

      {/* Bottom 4-Card Operational Row */}
      <BottomOperationalRow />
    </div>
  );
}
