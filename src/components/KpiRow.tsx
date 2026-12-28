"use client";

import { Tractor, Leaf, ShieldCheck, Cloud } from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";

export function KpiRow() {
  const { kpis, setActiveSection } = useAgriDev();

  const cards = [
    {
      label: "Active Listings",
      value: kpis.activeListingsCount.toLocaleString(),
      subtitle: "Produce Batches",
      icon: Tractor,
      iconWrap: "bg-blue-50 text-[#1D56D8]",
      accent: "hover:border-blue-300",
      target: "listings" as const,
    },
    {
      label: "Waste Diverted",
      value: `${kpis.wasteDivertedTons.toFixed(1)} t`,
      subtitle: "Food Saved",
      icon: Leaf,
      iconWrap: "bg-emerald-50 text-[#059669]",
      accent: "hover:border-emerald-300",
      target: "impact" as const,
    },
    {
      label: "Rescue Tier",
      value: String(kpis.rescueTierCount),
      subtitle: "Urgent Deals",
      icon: ShieldCheck,
      iconWrap: "bg-amber-50 text-[#D97706]",
      accent: "hover:border-amber-300",
      target: "listings" as const,
    },
    {
      label: "GHG Prevented",
      value: `${kpis.ghgPreventedTons.toFixed(1)} t CO₂e`,
      subtitle: "Climate Impact",
      icon: Cloud,
      iconWrap: "bg-slate-100 text-[#0F1E36]",
      accent: "hover:border-slate-300",
      target: "impact" as const,
    },
  ];

  return (
    <section
      aria-label="Key Performance Metrics"
      className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.label}
            type="button"
            onClick={() => setActiveSection(card.target)}
            className={`group flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 text-left shadow-xs transition-all hover:shadow-md sm:gap-4 sm:p-4 ${card.accent}`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 sm:h-12 sm:w-12 ${card.iconWrap}`}
            >
              <Icon className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
                {card.label}
              </p>
              <p className="mt-0.5 truncate text-lg font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
                {card.value}
              </p>
              <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
                {card.subtitle}
              </p>
            </div>
          </button>
        );
      })}
    </section>
  );
}
