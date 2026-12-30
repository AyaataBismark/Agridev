export type NavSection =
  | "dashboard"
  | "listings"
  | "shipments"
  | "impact"
  | "circular"
  | "pools"
  | "heatmap";

export type UserRole = "Trader" | "Farmer" | "Buyer" | "Driver";

export type CropKey =
  | "tomatoes"
  | "garden_eggs"
  | "plantains"
  | "mangoes"
  | "pineapples"
  | "onions"
  | "peppers";

export type ProduceGrade = "Grade-A" | "Grade-B" | "Grade-C";

export type ListingStatus =
  | "fresh"
  | "rescue_tier"
  | "rescued"
  | "diverted"
  | "sold";

export interface ProduceListing {
  id: string;
  batchCode: string;
  cropName: string;
  cropKey: CropKey;
  grade: ProduceGrade;
  marketLocation: string;
  originRegion: string;
  farmerName: string;
  imageUrl?: string;
  weightKg: number;
  crateCount: number;
  basePriceGhs: number;
  rescueDiscountPct: number;
  elapsedHours: number; // Relative to simulated clock offset 0
  shelfLifeTotalHours: number;
  avgTempC?: number;
  excursionCount?: number;
  harvestBatchId?: string;
  exportRejectSplit: boolean;
  status: ListingStatus;
  ghanaPostGps: string;
}

export type TransportMode = "Road" | "Sea" | "Air";

export interface ShipmentWaypoint {
  code: string;
  label: string;
  lat: number;
  lon: number;
  completed: boolean;
  checkedInAt?: string;
  checkinSource?: "gps" | "ussd" | "manual";
}

export interface CustodyEvent {
  id: string;
  fromParty: string;
  toParty: string;
  tempC: number;
  excursionFlag: boolean;
  note: string;
  timestamp: string;
}

export interface ExportDocMilestone {
  code: string;
  label: string;
  completed: boolean;
  updatedAt?: string;
}

export interface Shipment {
  id: string;
  trackingCode: string;
  mode: TransportMode;
  cargoTitle: string;
  cargoWeightKg: number;
  originName: string;
  destinationName: string;
  destinationPostalCode: string;
  currentSegment: string;
  nextWaypoint: string;
  etaHours: number;
  remainingShelfLifeHours: number;
  avgTempC?: number;
  delayHours?: number;
  excursionCount?: number;
  doorstepOtp?: string;
  otpVerified?: boolean;
  milkRunStopCount?: number;
  speedKmh: number;
  distanceTotalKm: number;
  distanceCompletedKm: number;
  carbonIntensityKgCo2ePerTkm: number;
  stageIndex: number; // 0..4
  progressPct: number; // 0..100
  status: "pending" | "in_transit" | "at_risk" | "diverted" | "delivered";
  landmarkNote: string;
  waypoints: ShipmentWaypoint[];
  custodyEvents?: CustodyEvent[];
  exportDocs?: ExportDocMilestone[];
  // Strict per-delivery party ownership (used by RLS & client filtering)
  farmerId?: string;
  driverId?: string;
  buyerId?: string;
  traderId?: string;
  driverPayoutGhs?: number;
  pickupWindow?: string;
}

export interface ImpactLedgerEntry {
  id: string;
  receiptCode: string;
  eventType:
    | "rescue_deal"
    | "mid_route_divert"
    | "grade_c_circular"
    | "milk_run_bundle"
    | "flash_bid";
  cropName: string;
  destination: string;
  foodDivertedKg: number;
  co2ePreventedKg: number;
  waterSavedLiters: number;
  revenueProtectedGhs: number;
  recordedByRole: UserRole;
  timestamp: string;
  batchId?: string;
  custodyCount?: number;
  factorVersion?: string;
  receiptHash?: string;
}

export interface CooperativePool {
  id: string;
  poolCode: string;
  title: string;
  poolType: "truckload" | "milk_run";
  corridor: string;
  cropName: string;
  cratesFilled: number;
  cratesTarget: number;
  pickupWindow: string;
  radiusKm: number;
  contributorCount: number;
  status: "open" | "dispatched" | "completed";
}

export interface CircularCreditEntry {
  id: string;
  entryType: "earn" | "redeem";
  points: number;
  description: string;
  partnerFacility: string;
  timestamp: string;
  status?: "pending" | "verified" | "redeemed";
  contaminationPassed?: boolean;
}

export interface BackhaulLoad {
  id: string;
  carrierName: string;
  route: string;
  departureWindow: string;
  crateCapacity: number;
  cratesReserved: number;
  discountPct: number;
  status: "open" | "full" | "in_transit";
}

export interface MarketNode {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  cratesAvailable: number;
  rescueTierRatioPct: number;
  glutLevel: "High" | "Medium" | "Low";
  topCrop: string;
  avgPricePerCrateGhs: number;
  suggestedAction: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  severity: "amber" | "emerald" | "blue";
  timestamp: string;
  read: boolean;
}

export interface OfflineQueuedAction {
  id: string;
  type:
    | "CREATE_LISTING"
    | "RESCUE_DEAL"
    | "FLASH_BID"
    | "DIVERT_GRADE_C"
    | "JOIN_POOL"
    | "CREATE_POOL"
    | "USSD_CHECKIN"
    | "CREATE_SHIPMENT"
    | "MID_ROUTE_DIVERT"
    | "CUSTODY_SCAN"
    | "STANDBY_LOCATION";
  summary: string;
  timestamp: string;
  status?: "pending" | "conflict" | "synced";
  retryCount?: number;
  errorNote?: string;
  /** Local-only standby telemetry payload. Never sent to public tables. */
  payload?: {
    lat: number;
    lon: number;
    accuracy: number;
    heading?: number | null;
  };
}

export interface RegisteredAccount {
  id: string;
  fullName: string;
  role: UserRole; // Strictly Farmer | Buyer | Driver | Trader (never Admin)
  contact: string; // Phone or email
  region: string;
  ghanaPostGps: string;
  createdAt: string;
}

export interface MarketplaceMessage {
  id: string;
  conversationId: string;
  listingId?: string;
  cropName?: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientName: string;
  text: string;
  imageUrl?: string;
  timestamp: string;
  status: "sent" | "delivered" | "read";
}

export interface PurchaseEnquiry {
  id: string;
  listingId: string;
  cropName: string;
  buyerId: string;
  buyerName: string;
  farmerName: string;
  quantityKg: number;
  proposedPriceGhs: number;
  note?: string;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
}

export interface CallLogEntry {
  id: string;
  peerName: string;
  cropName?: string;
  mode: "voice" | "video";
  direction: "outgoing" | "incoming";
  status: "connected" | "missed" | "ended" | "declined";
  durationSec: number;
  timestamp: string;
}

export interface AgriDevState {
  listings: ProduceListing[];
  shipments: Shipment[];
  impactLedger: ImpactLedgerEntry[];
  pools: CooperativePool[];
  creditEntries: CircularCreditEntry[];
  backhaulLoads: BackhaulLoad[];
  markets: MarketNode[];
  notifications: AppNotification[];
  offlineQueue: OfflineQueuedAction[];
  messages?: MarketplaceMessage[];
  enquiries?: PurchaseEnquiry[];
  callHistory?: CallLogEntry[];
  blockedUsers?: string[];
  clockOffsetHours: number;
  isOfflineMode: boolean;
  userRole: UserRole;
  currentUser?: RegisteredAccount | null;
  sandboxScenario?: string | null;
  baseStats: {
    baseActiveListingsOffset: number; // so initial KPI displays 248
    baseWasteDivertedTonsOffset: number; // so initial KPI displays 12.8 t
    baseRescueTierOffset: number; // so initial KPI displays 36
    baseGhgPreventedTonsOffset: number; // so initial KPI displays 28.4 t CO2e
  };
}
