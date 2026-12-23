export type MapActorKind = "driver" | "farmer" | "consumer";

export interface LiveMapActor {
  id: string;
  kind: MapActorKind;
  name: string;
  roleLabel: string;
  vehicleOrOrg: string;
  phone: string;
  lat: number;
  lon: number;
  status: "active" | "waiting" | "en_route" | "urgent" | "delivered";
  statusLabel: string;
  cargoSummary: string;
  locationLabel: string;
  ghanaPostGps?: string;
  etaText?: string;
  speedKmh?: number;
  headingDeg?: number;
  rating?: number;
  shelfLifeHours?: number;
  ussdCode?: string;
  // Optional route index interpolation for animated live movement
  routeKey?: "tamale_accra" | "madina_legon" | "tema_rotterdam" | "acc_london";
  initialProgress?: number; // 0..1
  speedFactor?: number; // progress delta per tick
  // Strict per-delivery ownership (users only see actors on their own deliveries)
  shipmentId?: string;
  farmerId?: string;
  driverId?: string;
  buyerId?: string;
  traderId?: string;
}

/**
 * Dense real-world GPS coordinates following the actual Ghana N10/N6 corridor:
 * Tamale -> Yapei -> Kintampo -> Techiman -> Offinso -> Kumasi -> Ejisu ->
 * Konongo -> Nkawkaw -> Bunso -> Suhum -> Nsawam -> Accra (Madina) -> East Legon
 */
export const ROAD_CORRIDOR_COORDS: [number, number][] = [
  [9.4034, -0.8424], // Tamale Central
  [9.1462, -1.1617], // Yapei
  [8.6361, -1.5255], // Buipe / Savannah crossing
  [8.0563, -1.7306], // Kintampo
  [7.8122, -1.8425], // Tuobodom
  [7.583, -1.93],    // Techiman
  [7.2116, -1.8168], // Nkoranza/Afrancho
  [6.9389, -1.6512], // Offinso
  [6.6885, -1.6244], // Kumasi Central
  [6.7219, -1.4728], // Ejisu
  [6.6167, -1.2167], // Konongo
  [6.5514, -0.7662], // Nkawkaw
  [6.2833, -0.4667], // Bunso Junction
  [6.0409, -0.45],   // Suhum
  [5.8089, -0.3503], // Nsawam
  [5.696, -0.205],   // Abokobi / Pantang
  [5.6685, -0.1667], // Madina Market
  [5.6502, -0.1615], // Legon Bypass
  [5.635, -0.155],   // East Legon Shell
];

/**
 * Street-level last-mile route inside Greater Accra:
 * Madina Market -> Zongo Junction -> Ritz Junction -> Legon Campus -> East Legon (GM-045-8921)
 */
export const MADINA_LEGON_LASTMILE: [number, number][] = [
  [5.6685, -0.1667], // Madina Market
  [5.6725, -0.1725], // Zongo Junction
  [5.6656, -0.1768], // Ritz Junction
  [5.6562, -0.1772], // Okponglo
  [5.6478, -0.1681], // Legon East Gate / Trinity Rd
  [5.6401, -0.1604], // Shiashie / Lagos Ave
  [5.635, -0.155],   // East Legon Doorstep (GM-045-8921)
];

/**
 * Smooth maritime reefer lane: Tema Port -> Gulf of Guinea -> Dakar -> Canaries -> Biscay -> Rotterdam
 */
export const SEA_CORRIDOR_COORDS: [number, number][] = [
  [5.62, 0.0],
  [4.8, -2.8],
  [3.9, -7.2],
  [4.4, -12.0],
  [8.2, -16.8],
  [14.7, -20.5],
  [21.4, -19.2],
  [28.1, -16.2],
  [35.2, -11.5],
  [42.1, -9.8],
  [46.8, -6.2],
  [50.1, -2.4],
  [51.9244, 4.4777],
];

/**
 * Trans-Saharan air cargo corridor: Kotoka (ACC) -> London Heathrow (LHR)
 */
export const AIR_CORRIDOR_COORDS: [number, number][] = [
  [5.6052, -0.1668],
  [12.4, 0.4],
  [19.5, 1.4],
  [27.8, 2.2],
  [36.75, 3.05],
  [43.3, 2.4],
  [48.85, 2.35],
  [51.47, -0.4543],
];

export const ROUTE_MAP = {
  tamale_accra: ROAD_CORRIDOR_COORDS,
  madina_legon: MADINA_LEGON_LASTMILE,
  tema_rotterdam: SEA_CORRIDOR_COORDS,
  acc_london: AIR_CORRIDOR_COORDS,
};

export function samplePolyline(
  coords: [number, number][],
  progress: number
): { lat: number; lon: number; headingDeg: number; splitIndex: number } {
  const t = Math.max(0, Math.min(1, progress));
  const scaled = t * (coords.length - 1);
  const idx = Math.min(coords.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = coords[idx];
  const b = coords[idx + 1];
  const lat = a[0] + (b[0] - a[0]) * frac;
  const lon = a[1] + (b[1] - a[1]) * frac;
  const headingDeg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return { lat, lon, headingDeg, splitIndex: idx };
}

export const INITIAL_LIVE_ACTORS: LiveMapActor[] = [
  // ================= DRIVERS (LIVE MOVING) =================
  {
    id: "drv-482",
    kind: "driver",
    name: "Kofi Asante",
    roleLabel: "Corridor Driver · #AG-482",
    vehicleOrOrg: "Isuzu Cold-Box (GW-4821-24)",
    phone: "+233 24 811 4920",
    lat: 6.6885,
    lon: -1.6244,
    status: "en_route",
    statusLabel: "En Route · Highway N6",
    cargoSummary: "840 kg Tomatoes & Garden Eggs (Ventilated Crates)",
    locationLabel: "Kumasi Bypass → Nkawkaw",
    ghanaPostGps: "GM-045-8921",
    etaText: "5h 24m",
    speedKmh: 62,
    rating: 4.9,
    shelfLifeHours: 14.2,
    ussdCode: "*713*AG-482*KUM#",
    routeKey: "tamale_accra",
    initialProgress: 0.49,
    speedFactor: 0.008,
    shipmentId: "shp-road-482",
    farmerId: "usr-demo-farmer",
    driverId: "usr-demo-driver",
    buyerId: "usr-demo-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "drv-aboboyaa",
    kind: "driver",
    name: "Ibrahim Musa",
    roleLabel: "Last-Mile Aboboyaa Rider",
    vehicleOrOrg: "Aboboyaa #AB-19 (Madina Dispatch)",
    phone: "+233 55 304 1182",
    lat: 5.6562,
    lon: -0.1772,
    status: "en_route",
    statusLabel: "Delivering · Milk-Run",
    cargoSummary: "6 crates Grade-B Tomatoes (Rescue -30%)",
    locationLabel: "Okponglo → East Legon Shell",
    ghanaPostGps: "GM-045-8921",
    etaText: "11 mins",
    speedKmh: 28,
    rating: 4.8,
    shelfLifeHours: 9.5,
    ussdCode: "*713*MR-19*OKP#",
    routeKey: "madina_legon",
    initialProgress: 0.42,
    speedFactor: 0.028,
    shipmentId: "shp-road-482",
    farmerId: "usr-demo-farmer",
    driverId: "usr-demo-driver",
    buyerId: "usr-demo-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "drv-okada",
    kind: "driver",
    name: "Yaw Mensah",
    roleLabel: "Express Okada Courier",
    vehicleOrOrg: "Honda Ace 125 (M-24-GR-882)",
    phone: "+233 20 912 7734",
    lat: 5.6401,
    lon: -0.1604,
    status: "active",
    statusLabel: "Approaching Drop-off",
    cargoSummary: "2 crates Garden Eggs (Hostel Order)",
    locationLabel: "Lagos Ave → Shiashie",
    ghanaPostGps: "GM-049-1127",
    etaText: "5 mins",
    speedKmh: 34,
    rating: 4.95,
    shelfLifeHours: 12.1,
    routeKey: "madina_legon",
    initialProgress: 0.78,
    speedFactor: 0.032,
    shipmentId: "shp-other-999",
    farmerId: "usr-other-farmer",
    driverId: "usr-other-driver",
    buyerId: "usr-other-buyer",
    traderId: "usr-other-trader",
  },
  {
    id: "drv-sea",
    kind: "driver",
    name: "Capt. Hendrik Visser",
    roleLabel: "Reefer Vessel · #AG-719",
    vehicleOrOrg: "MV Atlantic Fresh (IMO 9482104)",
    phone: "+31 10 555 0192",
    lat: 28.1,
    lon: -16.2,
    status: "en_route",
    statusLabel: "Atlantic Reefer Lane",
    cargoSummary: "14.5t Export Pineapples & Mangoes",
    locationLabel: "Canary Islands → Bay of Biscay",
    ghanaPostGps: "NL-3011-AA",
    etaText: "4d 0h",
    speedKmh: 34,
    rating: 5.0,
    shelfLifeHours: 148,
    routeKey: "tema_rotterdam",
    initialProgress: 0.56,
    speedFactor: 0.005,
    shipmentId: "shp-sea-719",
    farmerId: "usr-somanya-farmer",
    driverId: "usr-sea-captain",
    buyerId: "usr-rotterdam-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "drv-air",
    kind: "driver",
    name: "Flight AF-904 Cargo",
    roleLabel: "Air Freight · #AG-885",
    vehicleOrOrg: "A330 Belly-Hold (Cold ULD)",
    phone: "+44 20 7946 0821",
    lat: 36.75,
    lon: 3.05,
    status: "en_route",
    statusLabel: "Cruising FL360",
    cargoSummary: "620 kg Baby Peppers & Mangoes",
    locationLabel: "Algiers FIR → London (LHR)",
    ghanaPostGps: "SW1A-2AA",
    etaText: "3h 12m",
    speedKmh: 760,
    rating: 4.9,
    shelfLifeHours: 34,
    routeKey: "acc_london",
    initialProgress: 0.52,
    speedFactor: 0.007,
    shipmentId: "shp-air-885",
    farmerId: "usr-volta-farmer",
    driverId: "usr-air-carrier",
    buyerId: "usr-london-buyer",
    traderId: "usr-export-trader",
  },

  // ================= FARMERS (FARM-GATE PINS) =================
  {
    id: "frm-tamale",
    kind: "farmer",
    name: "Ama Mensah",
    roleLabel: "Smallholder Tomato Grower",
    vehicleOrOrg: "Navrongo–Tamale Co-op",
    phone: "+233 24 551 0912",
    lat: 9.423,
    lon: -0.858,
    status: "urgent",
    statusLabel: "Rescue Ready (-30%)",
    cargoSummary: "9 crates Grade-B Tomatoes (180 kg)",
    locationLabel: "Tamale Central Consolidation Bay",
    ghanaPostGps: "NT-015-9902",
    shelfLifeHours: 14,
    shipmentId: "shp-road-482",
    farmerId: "usr-demo-farmer",
    driverId: "usr-demo-driver",
    buyerId: "usr-demo-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "frm-techiman",
    kind: "farmer",
    name: "Adwoa Sarfo",
    roleLabel: "Tomato & Pepper Farmer",
    vehicleOrOrg: "Bono East Harvest Group",
    phone: "+233 54 662 3401",
    lat: 7.594,
    lon: -1.946,
    status: "waiting",
    statusLabel: "Waiting for Pickup Pool",
    cargoSummary: "14 / 20 crates pooled (#PL-204)",
    locationLabel: "Techiman Feeder Road Hub",
    ghanaPostGps: "BT-024-4410",
    shelfLifeHours: 22,
    farmerId: "usr-techiman-farmer",
    traderId: "usr-demo-trader",
  },
  {
    id: "frm-kumasi",
    kind: "farmer",
    name: "Akua Boateng",
    roleLabel: "Plantain Producer",
    vehicleOrOrg: "Mampong Green Farms",
    phone: "+233 27 890 1122",
    lat: 6.72,
    lon: -1.58,
    status: "active",
    statusLabel: "Crates Sealed & Cold",
    cargoSummary: "14 crates Grade-A Plantains (350 kg)",
    locationLabel: "Kumasi-Mampong Farm Gate",
    ghanaPostGps: "AK-039-5028",
    shelfLifeHours: 112,
    farmerId: "usr-kumasi-farmer",
  },
  {
    id: "frm-somanya",
    kind: "farmer",
    name: "Kofi Osei",
    roleLabel: "Mango Export Co-op",
    vehicleOrOrg: "Eastern Mango Growers",
    phone: "+233 20 443 9981",
    lat: 6.101,
    lon: -0.015,
    status: "active",
    statusLabel: "Export Split Active",
    cargoSummary: "21 crates Mangoes (Local Rescue Split)",
    locationLabel: "Somanya Packhouse",
    ghanaPostGps: "GT-028-4419",
    shelfLifeHours: 44,
    shipmentId: "shp-sea-719",
    farmerId: "usr-somanya-farmer",
    driverId: "usr-sea-captain",
    buyerId: "usr-rotterdam-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "frm-abakrampa",
    kind: "farmer",
    name: "Esi Takyi",
    roleLabel: "Pineapple Grower",
    vehicleOrOrg: "Central Coast Farms",
    phone: "+233 50 119 4520",
    lat: 5.215,
    lon: -1.19,
    status: "urgent",
    statusLabel: "Divert to BSF / Juice",
    cargoSummary: "7 crates Overripe Pineapples (140 kg)",
    locationLabel: "Abakrampa Junction",
    ghanaPostGps: "CC-012-7743",
    shelfLifeHours: 16,
    farmerId: "usr-abakrampa-farmer",
  },

  // ================= CONSUMERS / BUYERS (DOORSTEP PINS) =================
  {
    id: "cns-legon-hostel",
    kind: "consumer",
    name: "East Legon Student Hostels",
    roleLabel: "Bulk Rescue Buyer",
    vehicleOrOrg: "Evandy & Bani Kitchens",
    phone: "+233 30 250 1200",
    lat: 5.635,
    lon: -0.155,
    status: "active",
    statusLabel: "Waiting Delivery · 11m",
    cargoSummary: "Ordered 6 crates Grade-B Tomatoes (-30%)",
    locationLabel: "East Legon, Opposite Shell",
    ghanaPostGps: "GM-045-8921",
    etaText: "11 mins",
    shipmentId: "shp-road-482",
    farmerId: "usr-demo-farmer",
    driverId: "usr-demo-driver",
    buyerId: "usr-demo-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "cns-madina-vendor",
    kind: "consumer",
    name: "Auntie Beatrice Chop Bar",
    roleLabel: "Local Food Vendor",
    vehicleOrOrg: "Madina Zongo Junction",
    phone: "+233 24 109 8842",
    lat: 5.6725,
    lon: -0.1725,
    status: "active",
    statusLabel: "Open for Flash-Rescue",
    cargoSummary: "Wants 2–3 crates Tomatoes daily",
    locationLabel: "Madina Zongo Junction",
    ghanaPostGps: "GM-041-2209",
    etaText: "6 mins",
    buyerId: "usr-madina-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "cns-bioloop",
    kind: "consumer",
    name: "BioLoop Accra BSF Farm",
    roleLabel: "Circular Offtaker",
    vehicleOrOrg: "Black Soldier Fly Feed Unit",
    phone: "+233 55 771 0043",
    lat: 5.595,
    lon: -0.258,
    status: "active",
    statusLabel: "Accepting Grade-C Lots",
    cargoSummary: "Zero-landfill compost & protein feed (+50 pts)",
    locationLabel: "Pokuase / Amasaman Hub",
    ghanaPostGps: "GA-312-9087",
    buyerId: "usr-bioloop",
  },
  {
    id: "cns-agbo-buyer",
    kind: "consumer",
    name: "Makola Caterers Union",
    roleLabel: "Wholesale Buyer",
    vehicleOrOrg: "Central Accra Kitchens",
    phone: "+233 24 338 5521",
    lat: 5.547,
    lon: -0.207,
    status: "waiting",
    statusLabel: "Awaiting Truck #AG-482",
    cargoSummary: "10 crates Red Onions & Peppers",
    locationLabel: "Makola Market Gate 3",
    ghanaPostGps: "GA-112-6674",
    etaText: "5h 40m",
    buyerId: "usr-makola-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "cns-rotterdam",
    kind: "consumer",
    name: "Maasvlakte Cold Dock 14",
    roleLabel: "International Buyer (Sea)",
    vehicleOrOrg: "EuroFresh Produce BV",
    phone: "+31 10 882 3011",
    lat: 51.9244,
    lon: 4.4777,
    status: "waiting",
    statusLabel: "Berth Reserved · 4d",
    cargoSummary: "14.5t Export Pineapples & Mangoes",
    locationLabel: "Rotterdam, Netherlands",
    ghanaPostGps: "NL-3011-AA",
    etaText: "4d 0h",
    shipmentId: "shp-sea-719",
    farmerId: "usr-somanya-farmer",
    driverId: "usr-sea-captain",
    buyerId: "usr-rotterdam-buyer",
    traderId: "usr-demo-trader",
  },
  {
    id: "cns-london",
    kind: "consumer",
    name: "Heathrow Perishables T4",
    roleLabel: "International Buyer (Air)",
    vehicleOrOrg: "London Fresh Market Ltd",
    phone: "+44 20 8745 0901",
    lat: 51.47,
    lon: -0.4543,
    status: "active",
    statusLabel: "Customs Pre-Cleared",
    cargoSummary: "620 kg Baby Peppers & Mangoes",
    locationLabel: "London Heathrow (LHR)",
    ghanaPostGps: "SW1A-2AA",
    etaText: "3h 12m",
    shipmentId: "shp-air-885",
    farmerId: "usr-volta-farmer",
    driverId: "usr-air-carrier",
    buyerId: "usr-london-buyer",
    traderId: "usr-export-trader",
  },
];
