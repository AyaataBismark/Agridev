"use client";

import {
  Clock,
  RotateCcw,
  Database,
  BookOpen,
  PackageCheck,
  Sparkles,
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
    state,
    advanceClock,
    resetDemoState,
    supabaseReady,
    setMethodologyOpen,
    runSandboxScenario,
    exportPilotEvidenceBundle,
  } = useAgriDev();

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Command Bar: Persistence, Judge Sandbox (#19), Methodology (#12), Evidence Bundle (#20) */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-bold text-[#0F1E36]">Command Center</span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            <Database className="h-3 w-3 text-[#1D56D8]" />
            {supabaseReady ? "Supabase Connected" : "Local Zero-Cost Mode"}
          </span>
          {state.clockOffsetHours > 0 && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
              Sim Clock +{state.clockOffsetHours}h
            </span>
          )}
          {state.sandboxScenario && (
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#1D56D8]">
              Sandbox: {state.sandboxScenario}
            </span>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {/* Scripted Judge / Demo Sandbox Events (#19) */}
          <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <span className="inline-flex items-center gap-1 px-2 text-[10px] font-bold uppercase text-slate-500">
              <Sparkles className="h-3 w-3 text-[#1D56D8]" />
              Sandbox:
            </span>
            <button
              type="button"
              onClick={() => runSandboxScenario("heatwave_delay")}
              className="whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
            >
              Heatwave Delay
            </button>
            <button
              type="button"
              onClick={() => runSandboxScenario("glut_surge")}
              className="whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              Glut Surge
            </button>
            <button
              type="button"
              onClick={() => runSandboxScenario("offline_conflict")}
              className="whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold text-[#1D56D8] hover:bg-blue-100"
            >
              Sync Conflict
            </button>
          </div>

          <button
            type="button"
            onClick={() => advanceClock(4)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100"
          >
            <Clock className="h-3.5 w-3.5" />
            +4h
          </button>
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
            title="Reset demo sandbox"
            aria-label="Reset demo sandbox"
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
