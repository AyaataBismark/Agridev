"use client";

import type { CropKey } from "@/types/agridev";

export function TwinLeafLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#10B981" fillOpacity="0.16" />
      <path
        d="M17.5 27C10.5 26 7.5 20.5 8 11.5C15.5 11.5 19.5 15.8 17.5 27Z"
        fill="#10B981"
      />
      <path
        d="M18.5 27C17 16.5 21 10.2 28.5 9.5C29 19 25.5 25.5 18.5 27Z"
        fill="#34D399"
      />
      <path
        d="M17.5 27C15 21.5 13 17.5 10.5 14.5M18.5 27C21 21 23.5 16.5 26 12.5"
        stroke="#064E3B"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
    </svg>
  );
}

export function TomatoesArtwork({ className = "h-24 w-28" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 110" fill="none" className={className} aria-label="Fresh Grade-B tomatoes">
      <defs>
        <radialGradient id="tomMain" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FF7A66" />
          <stop offset="45%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
        <radialGradient id="tomBack" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="55%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </radialGradient>
        <radialGradient id="tomLeft" cx="32%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="48%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </radialGradient>
      </defs>
      {/* Ground shadow */}
      <ellipse cx="72" cy="96" rx="52" ry="9" fill="#0F172A" fillOpacity="0.14" />
      {/* Back tomato */}
      <ellipse cx="86" cy="52" rx="28" ry="25" fill="url(#tomBack)" />
      <path d="M84 29c-2-5 3-10 7-11" stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M84 29l-9-3 5 6-6 6 9-3 4 7 2-8 9-1-8-4 2-7-6 5z" fill="#16A34A" />
      <ellipse cx="77" cy="44" rx="7" ry="4" transform="rotate(-24 77 44)" fill="#FFFFFF" fillOpacity="0.32" />
      {/* Left tomato */}
      <ellipse cx="47" cy="64" rx="28" ry="26" fill="url(#tomLeft)" />
      <path d="M47 40l-8-4 4 6-6 5 8-2 3 7 3-7 8 1-6-5 2-7-8 6z" fill="#15803D" />
      <ellipse cx="38" cy="54" rx="7.5" ry="4" transform="rotate(-28 38 54)" fill="#FFFFFF" fillOpacity="0.35" />
      {/* Front main glossy tomato */}
      <ellipse cx="80" cy="70" rx="31" ry="27" fill="url(#tomMain)" />
      <path d="M80 44c0-6 2-10 6-12" stroke="#14532D" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M80 45l-10-4 6 7-8 6 10-2 3 8 4-8 10 1-8-6 4-7-11 5z" fill="#22C55E" />
      <ellipse cx="68" cy="60" rx="9" ry="4.5" transform="rotate(-24 68 60)" fill="#FFFFFF" fillOpacity="0.38" />
      <circle cx="94" cy="60" r="2.2" fill="#FFFFFF" fillOpacity="0.28" />
    </svg>
  );
}

export function CircularSproutArtwork({ className = "h-20 w-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 92" fill="none" className={className} aria-label="Fertile soil and sprout">
      <defs>
        <linearGradient id="soilGrad" x1="60" y1="54" x2="60" y2="88" gradientUnits="userSpaceOnUse">
          <stop stopColor="#78350F" />
          <stop offset="1" stopColor="#451A03" />
        </linearGradient>
        <linearGradient id="leafL" x1="25" y1="20" x2="60" y2="55" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4ADE80" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="leafR" x1="95" y1="16" x2="60" y2="55" gradientUnits="userSpaceOnUse">
          <stop stopColor="#34D399" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="48" r="36" fill="#ECFDF5" />
      {/* Soil mound */}
      <path d="M18 78C24 58 42 54 60 54C78 54 96 58 102 78C90 85 30 85 18 78Z" fill="url(#soilGrad)" />
      <circle cx="38" cy="70" r="2.5" fill="#92400E" />
      <circle cx="72" cy="73" r="3" fill="#92400E" />
      <circle cx="56" cy="66" r="2" fill="#B45309" />
      <circle cx="84" cy="69" r="2" fill="#78350F" />
      {/* Stem */}
      <path d="M60 58C60 44 60 35 60 28" stroke="#059669" strokeWidth="4" strokeLinecap="round" />
      {/* Left leaf */}
      <path d="M59 42C41 42 29 33 27 19C41 18 56 26 59 42Z" fill="url(#leafL)" />
      <path d="M58 41C48 34 39 28 32 23" stroke="#ECFDF5" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.6" />
      {/* Right leaf */}
      <path d="M61 36C79 36 92 26 94 12C79 12 64 21 61 36Z" fill="url(#leafR)" />
      <path d="M62 35C73 27 82 21 89 16" stroke="#ECFDF5" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.6" />
    </svg>
  );
}

export function WoodenCrateArtwork({ className = "h-20 w-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 92" fill="none" className={className} aria-label="Wooden produce crate">
      <defs>
        <linearGradient id="crateFront" x1="20" y1="36" x2="100" y2="82" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D97706" />
          <stop offset="1" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="83" rx="44" ry="6" fill="#0F172A" fillOpacity="0.14" />
      {/* Produce peeking out */}
      <circle cx="38" cy="34" r="10" fill="#EF4444" />
      <circle cx="54" cy="30" r="11" fill="#22C55E" />
      <circle cx="71" cy="32" r="10.5" fill="#F59E0B" />
      <circle cx="85" cy="35" r="9.5" fill="#DC2626" />
      <circle cx="48" cy="36" r="9" fill="#16A34A" />
      <circle cx="64" cy="37" r="9.5" fill="#FB7185" />
      {/* Crate back & interior */}
      <rect x="20" y="37" width="80" height="44" rx="3" fill="#78350F" />
      {/* Horizontal slats */}
      <rect x="18" y="39" width="84" height="10" rx="2" fill="url(#crateFront)" stroke="#78350F" strokeWidth="1" />
      <rect x="18" y="53" width="84" height="10" rx="2" fill="#B45309" stroke="#78350F" strokeWidth="1" />
      <rect x="18" y="67" width="84" height="11" rx="2" fill="url(#crateFront)" stroke="#78350F" strokeWidth="1" />
      {/* Side vertical braces */}
      <rect x="20" y="37" width="8" height="44" rx="1.5" fill="#92400E" />
      <rect x="92" y="37" width="8" height="44" rx="1.5" fill="#92400E" />
      {/* Wood nails */}
      <circle cx="24" cy="44" r="1.2" fill="#FEF3C7" />
      <circle cx="24" cy="58" r="1.2" fill="#FEF3C7" />
      <circle cx="24" cy="72" r="1.2" fill="#FEF3C7" />
      <circle cx="96" cy="44" r="1.2" fill="#FEF3C7" />
      <circle cx="96" cy="58" r="1.2" fill="#FEF3C7" />
      <circle cx="96" cy="72" r="1.2" fill="#FEF3C7" />
    </svg>
  );
}

export function CropMiniBadge({ cropKey }: { cropKey: CropKey }) {
  const palette: Record<CropKey, { bg: string; dot: string; label: string }> = {
    tomatoes: { bg: "bg-rose-50 text-rose-700 border-rose-200", dot: "bg-rose-500", label: "TOM" },
    garden_eggs: { bg: "bg-lime-50 text-lime-700 border-lime-200", dot: "bg-lime-500", label: "GEG" },
    plantains: { bg: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500", label: "PLT" },
    mangoes: { bg: "bg-orange-50 text-orange-700 border-orange-200", dot: "bg-orange-500", label: "MNG" },
    pineapples: { bg: "bg-yellow-50 text-yellow-700 border-yellow-200", dot: "bg-yellow-500", label: "PIN" },
    onions: { bg: "bg-purple-50 text-purple-700 border-purple-200", dot: "bg-purple-500", label: "ONI" },
    peppers: { bg: "bg-red-50 text-red-700 border-red-200", dot: "bg-red-500", label: "PEP" },
  };
  const cfg = palette[cropKey];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wide ${cfg.bg}`}>
      <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}
