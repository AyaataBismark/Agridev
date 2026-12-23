"use client";

import { X, BookOpen, CheckCircle2 } from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { FACTOR_VERSION, METHODOLOGY_ASSUMPTIONS } from "@/lib/advancedEngine";

export function MethodologyDrawer() {
  const { methodologyOpen, setMethodologyOpen } = useAgriDev();

  if (!methodologyOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
        onClick={() => setMethodologyOpen(false)}
      />
      <div className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0F1E36] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-extrabold">
                Methodology & Assumptions
              </h2>
              <p className="text-[11px] text-slate-300">
                Factor Version: <span className="font-mono font-bold text-emerald-300">{FACTOR_VERSION}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMethodologyOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
            aria-label="Close methodology drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          <p className="text-xs leading-relaxed text-slate-600">
            Every AGRIDEV climate receipt, Arrhenius perishability timer, and
            circular point minting event uses deterministic, auditable equations
            versioned under <code className="font-mono font-bold text-[#1D56D8]">{FACTOR_VERSION}</code>.
          </p>

          {METHODOLOGY_ASSUMPTIONS.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                <h3 className="text-xs font-extrabold text-[#0F1E36]">
                  {item.title}
                </h3>
              </div>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-[#0F1E36] px-3 py-2 font-mono text-[11px] text-emerald-300">
                {item.formula}
              </pre>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
