"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Snowflake,
  Sun,
  Thermometer,
  Volume2,
  Wind,
} from "lucide-react";
import { computeArrheniusDecay } from "@/lib/advancedEngine";
import { formatHoursLabel, speakText } from "@/lib/fao";

type StorageMode = "ambient" | "shaded" | "cold";

interface ShelfLifeMeterProps {
  cropName: string;
  baseShelfLifeHours: number;
  elapsedHours: number;
  avgTempC?: number;
  excursionCount?: number;
  compact?: boolean;
}

const STORAGE_PRESETS: Record<
  StorageMode,
  {
    label: string;
    icon: typeof Sun;
    getTemp: (baseTemp: number) => number;
  }
> = {
  ambient: {
    label: "Ambient",
    icon: Sun,
    getTemp: (baseTemp) => baseTemp,
  },
  shaded: {
    label: "Evap Shade",
    icon: Wind,
    getTemp: (baseTemp) => Math.max(14, baseTemp - 5),
  },
  cold: {
    label: "Cold Chain",
    icon: Snowflake,
    getTemp: () => 8,
  },
};

const BAND_STYLES: Record<
  "SAFE" | "WATCH" | "RESCUE" | "CRITICAL",
  {
    badge: string;
    pill: string;
    segment: string;
    glow: string;
  }
> = {
  SAFE: {
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    pill: "text-emerald-700",
    segment: "bg-emerald-500",
    glow: "ring-2 ring-emerald-400/50",
  },
  WATCH: {
    badge: "bg-sky-100 text-sky-800 border-sky-200",
    pill: "text-sky-700",
    segment: "bg-sky-500",
    glow: "ring-2 ring-sky-400/50",
  },
  RESCUE: {
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    pill: "text-amber-700",
    segment: "bg-amber-500",
    glow: "ring-2 ring-amber-400/60",
  },
  CRITICAL: {
    badge: "bg-rose-100 text-rose-800 border-rose-200",
    pill: "text-rose-700",
    segment: "bg-rose-500",
    glow: "ring-2 ring-rose-400/70",
  },
};

export function ShelfLifeMeter({
  cropName,
  baseShelfLifeHours,
  elapsedHours,
  avgTempC = 25,
  excursionCount = 0,
  compact = false,
}: ShelfLifeMeterProps) {
  const [expanded, setExpanded] = useState(false);
  const [storageMode, setStorageMode] = useState<StorageMode>("ambient");
  const [extraDelayHours, setExtraDelayHours] = useState(0);

  const activeTempC = STORAGE_PRESETS[storageMode].getTemp(avgTempC);
  const decay = computeArrheniusDecay({
    baseShelfLifeHours,
    elapsedHours,
    transitDurationHours: 2.5,
    avgTempC: activeTempC,
    delayHours: extraDelayHours,
    excursionCount,
  });

  const remainingPct = Math.max(0, Math.min(100, 100 - decay.elapsedPct));
  const filledSegments = Math.max(
    decay.remainingHours > 0 ? 1 : 0,
    Math.round(remainingPct / 10)
  );
  const style = BAND_STYLES[decay.riskBand];

  const handleSpeak = () => {
    speakText(
      `${cropName}: ${STORAGE_PRESETS[storageMode].label} storage at ${activeTempC} degrees Celsius` +
        (extraDelayHours > 0 ? ` with ${extraDelayHours} hours pickup delay` : "") +
        `. ${formatHoursLabel(decay.remainingHours)} of shelf life remaining. Status ${decay.riskBand}.`
    );
  };

  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-slate-50/80 transition-colors ${
        compact ? "p-2.5" : "p-3"
      }`}
    >
      {/* Top interactive trigger row */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${style.badge}`}
          >
            <Thermometer className="h-3 w-3" />
            {decay.riskBand}
          </span>
          <span className="truncate text-[11px] font-semibold text-slate-600">
            {activeTempC}°C · {decay.thermalMultiplier}x
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className={`text-xs font-extrabold tabular-nums ${style.pill}`}>
            {formatHoursLabel(decay.remainingHours)} left
          </span>
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-slate-500 shadow-2xs">
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </span>
        </div>
      </button>

      {/* 10-segment Freshness-Remaining Gauge */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-label={`Toggle interactive shelf-life simulator for ${cropName}`}
        className="mt-2 grid w-full grid-cols-10 gap-1"
      >
        {Array.from({ length: 10 }, (_, idx) => {
          const isFilled = idx < filledSegments;
          const isLeadingEdge = isFilled && idx === filledSegments - 1;
          return (
            <span
              key={idx}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                isFilled
                  ? `${style.segment} ${isLeadingEdge ? style.glow : ""}`
                  : "bg-slate-200/80"
              }`}
            />
          );
        })}
      </button>

      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
        <span>{Math.round(remainingPct)}% freshness left</span>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="font-semibold text-[#1D56D8] hover:underline"
        >
          {expanded ? "Hide simulator" : "Tap to simulate storage"}
        </button>
      </div>

      {/* Interactive Storage & Pickup Delay What-If Simulator */}
      {expanded && (
        <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-2.5">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Storage Condition
              </span>
              <button
                type="button"
                onClick={handleSpeak}
                className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-2xs hover:bg-slate-100"
              >
                <Volume2 className="h-3 w-3 text-emerald-600" />
                Speak
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(STORAGE_PRESETS) as StorageMode[]).map((mode) => {
                const preset = STORAGE_PRESETS[mode];
                const Icon = preset.icon;
                const active = storageMode === mode;
                const temp = preset.getTemp(avgTempC);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setStorageMode(mode)}
                    className={`flex min-h-[38px] flex-col items-center justify-center rounded-lg border px-1.5 py-1 text-center transition-all ${
                      active
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-1 text-[10px] font-bold">
                      <Icon className="h-3 w-3" />
                      {preset.label}
                    </span>
                    <span className="text-[9px] text-slate-500">{temp}°C</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-slate-400" />
                Pickup Delay Simulation
              </span>
              <span className="font-mono text-slate-800">+{extraDelayHours}h</span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={extraDelayHours}
              onChange={(e) => setExtraDelayHours(Number(e.target.value))}
              aria-label="Simulate pickup delay hours"
              className="h-2 w-full cursor-pointer accent-emerald-600"
            />
          </div>
        </div>
      )}
    </div>
  );
}
