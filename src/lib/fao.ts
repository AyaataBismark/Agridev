import type { CropKey, ProduceListing, TransportMode } from "@/types/agridev";

/**
 * Crop-specific FAO-inspired impact factors per kilogram of food rescued
 * or diverted from landfill.
 */
export const CROP_FAO_FACTORS: Record<
  CropKey,
  {
    label: string;
    co2ePerKg: number; // kg CO2e prevented (landfill methane + embodied)
    waterLitersPerKg: number; // embodied water saved (L/kg)
    defaultShelfLifeHours: number;
    defaultPricePerKgGhs: number;
  }
> = {
  tomatoes: {
    label: "Tomatoes",
    co2ePerKg: 2.1,
    waterLitersPerKg: 214,
    defaultShelfLifeHours: 72,
    defaultPricePerKgGhs: 5.3,
  },
  garden_eggs: {
    label: "Garden Eggs",
    co2ePerKg: 1.85,
    waterLitersPerKg: 185,
    defaultShelfLifeHours: 64,
    defaultPricePerKgGhs: 5.4,
  },
  plantains: {
    label: "Plantains",
    co2ePerKg: 1.65,
    waterLitersPerKg: 790,
    defaultShelfLifeHours: 144,
    defaultPricePerKgGhs: 5.2,
  },
  mangoes: {
    label: "Mangoes",
    co2ePerKg: 2.25,
    waterLitersPerKg: 1800,
    defaultShelfLifeHours: 120,
    defaultPricePerKgGhs: 7.5,
  },
  pineapples: {
    label: "Pineapples",
    co2ePerKg: 1.75,
    waterLitersPerKg: 255,
    defaultShelfLifeHours: 96,
    defaultPricePerKgGhs: 3.7,
  },
  onions: {
    label: "Onions",
    co2ePerKg: 1.3,
    waterLitersPerKg: 272,
    defaultShelfLifeHours: 240,
    defaultPricePerKgGhs: 6.2,
  },
  peppers: {
    label: "Peppers",
    co2ePerKg: 2.05,
    waterLitersPerKg: 300,
    defaultShelfLifeHours: 80,
    defaultPricePerKgGhs: 8.4,
  },
};

export interface PerishabilitySnapshot {
  elapsedHours: number;
  remainingHours: number;
  elapsedPct: number;
  remainingPct: number;
  isRescueTier: boolean;
  isExpired: boolean;
  effectivePriceGhs: number;
  discountAppliedPct: number;
}

export function computePerishability(
  listing: ProduceListing,
  clockOffsetHours: number
): PerishabilitySnapshot {
  const elapsedHours = Math.max(0, listing.elapsedHours + clockOffsetHours);
  const remainingHours = Math.max(0, listing.shelfLifeTotalHours - elapsedHours);
  const elapsedPct = Math.min(
    100,
    (elapsedHours / listing.shelfLifeTotalHours) * 100
  );
  const remainingPct = Math.max(0, 100 - elapsedPct);
  const isRescueTier =
    elapsedPct >= 70 ||
    listing.status === "rescue_tier" ||
    listing.grade === "Grade-C";
  const isExpired = remainingHours <= 0;
  const discountAppliedPct = isRescueTier ? listing.rescueDiscountPct : 0;
  const effectivePriceGhs = Number(
    (listing.basePriceGhs * (1 - discountAppliedPct / 100)).toFixed(2)
  );

  return {
    elapsedHours: Number(elapsedHours.toFixed(1)),
    remainingHours: Number(remainingHours.toFixed(1)),
    elapsedPct: Number(elapsedPct.toFixed(1)),
    remainingPct: Number(remainingPct.toFixed(1)),
    isRescueTier,
    isExpired,
    effectivePriceGhs,
    discountAppliedPct,
  };
}

export function computeImpactMetrics(
  cropKey: CropKey,
  weightKg: number,
  protectedRevenueGhs: number
) {
  const factor = CROP_FAO_FACTORS[cropKey];
  return {
    foodDivertedKg: Number(weightKg.toFixed(1)),
    co2ePreventedKg: Number((weightKg * factor.co2ePerKg).toFixed(1)),
    waterSavedLiters: Math.round(weightKg * factor.waterLitersPerKg),
    revenueProtectedGhs: Number(protectedRevenueGhs.toFixed(2)),
  };
}

export function formatHoursLabel(hours: number): string {
  if (hours <= 0) return "Expired";
  if (hours < 24) return `${Math.round(hours)}h`;
  const days = Math.floor(hours / 24);
  const rem = Math.round(hours % 24);
  return rem > 0 ? `${days}d ${rem}h` : `${days}d`;
}

export const MODE_SPECS: Record<
  TransportMode,
  {
    carbonIntensityKgPerTkm: number;
    avgSpeedKmh: number;
    label: string;
    costPerKgGhs: number;
    samplePostal: string;
  }
> = {
  Road: {
    carbonIntensityKgPerTkm: 0.096,
    avgSpeedKmh: 58,
    label: "Road Corridor & Doorstep",
    costPerKgGhs: 1.8,
    samplePostal: "GM-045-8921",
  },
  Sea: {
    carbonIntensityKgPerTkm: 0.014,
    avgSpeedKmh: 34,
    label: "Global Reefer Container",
    costPerKgGhs: 4.5,
    samplePostal: "NL-3011-AA",
  },
  Air: {
    carbonIntensityKgPerTkm: 0.602,
    avgSpeedKmh: 760,
    label: "Express Belly-Hold Cargo",
    costPerKgGhs: 28.0,
    samplePostal: "SW1A-2AA",
  },
};

export function estimateDoorstepQuote(
  postalCode: string,
  weightKg: number,
  mode: TransportMode
) {
  const cleaned = postalCode.trim().toUpperCase();
  const isGhanaPost = /^G[A-Z]-\d{3}-\d{4}$/.test(cleaned);
  const isNetherlands = /^\d{4}\s?[A-Z]{2}$/.test(cleaned) || cleaned.startsWith("NL-");
  const isUK = /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/.test(cleaned) || cleaned.startsWith("SW");

  const distanceKm = isGhanaPost
    ? mode === "Road"
      ? 612
      : mode === "Sea"
        ? 680
        : 540
    : isNetherlands
      ? mode === "Road"
        ? 6200
        : mode === "Sea"
          ? 7420
          : 5110
      : isUK
        ? mode === "Road"
          ? 6450
          : mode === "Sea"
            ? 7180
            : 5095
        : mode === "Road"
          ? 420
          : mode === "Sea"
            ? 6850
            : 5100;

  const spec = MODE_SPECS[mode];
  const etaHours = Number((distanceKm / spec.avgSpeedKmh).toFixed(1));
  const co2eKg = Number(
    ((weightKg / 1000) * distanceKm * spec.carbonIntensityKgPerTkm).toFixed(2)
  );
  const shippingCostGhs = Number((weightKg * spec.costPerKgGhs).toFixed(2));
  const destinationLabel = isGhanaPost
    ? `GhanaPostGPS (${cleaned})`
    : isNetherlands
      ? `Rotterdam, NL (${cleaned})`
      : isUK
        ? `London, UK (${cleaned})`
        : `Doorstep Pin (${cleaned || spec.samplePostal})`;

  return {
    destinationLabel,
    distanceKm,
    etaHours,
    co2eKg,
    shippingCostGhs,
    isGhanaPost,
  };
}

/**
 * Parses simulated non-smartphone driver USSD check-ins:
 * Format: *713*shipment_id*waypoint_code#
 * Example: *713*AG-482*KUM#
 */
export function parseUssdCheckIn(raw: string): {
  valid: boolean;
  shipmentCode?: string;
  waypointCode?: string;
  error?: string;
} {
  const match = raw.trim().toUpperCase().match(/^\*713\*([A-Z0-9-]+)\*([A-Z0-9-]+)#$/);
  if (!match) {
    return {
      valid: false,
      error: "Use format *713*SHIPMENT*WAYPOINT# (e.g. *713*AG-482*KUM#)",
    };
  }
  return {
    valid: true,
    shipmentCode: match[1],
    waypointCode: match[2],
  };
}

/**
 * Zero-cost Web Speech API voice readout for low-literacy & hands-free market traders.
 */
export function speakText(text: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-GB";
  utterance.rate = 0.96;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
  return true;
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = "text/plain;charset=utf-8"
) {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
