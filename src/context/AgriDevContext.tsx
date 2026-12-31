"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DRIVER_AVAILABLE_SHIPMENT, INITIAL_AGRIDEV_STATE } from "@/lib/seedData";
import {
  CROP_FAO_FACTORS,
  MODE_SPECS,
  computeImpactMetrics,
  computePerishability,
  downloadTextFile,
  estimateDoorstepQuote,
  parseUssdCheckIn,
} from "@/lib/fao";
import {
  FACTOR_VERSION,
  computeReceiptHashSync,
  type FlashBidOffer,
} from "@/lib/advancedEngine";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { hashPassword, verifyPassword } from "@/lib/clientAuth";
import { publishCommsSignal, subscribeCommsSignals } from "@/lib/commsChannel";
import {
  DEMO_USER_IDS,
  isSectionAllowedForRole,
  isUserPartyToShipment,
} from "@/lib/ownership";
import type {
  AgriDevState,
  CallLogEntry,
  CropKey,
  MarketplaceMessage,
  PurchaseEnquiry,
  NavSection,
  OfflineQueuedAction,
  ProduceGrade,
  ProduceListing,
  RegisteredAccount,
  Shipment,
  TransportMode,
  UserRole,
} from "@/types/agridev";

const STORAGE_KEY = "agridev_state_v1";
const ACCOUNTS_KEY = "agridev_accounts_v1";

interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: "emerald" | "amber" | "blue" | "rose";
}

interface AgriDevContextValue {
  state: AgriDevState;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  selectedMode: TransportMode;
  setSelectedMode: (mode: TransportMode) => void;
  selectedShipmentId: string | null;
  setSelectedShipmentId: (id: string | null) => void;
  trackAssignedShipment: (trackingCode: string) => { ok: boolean; message: string };
  userShipments: Shipment[];
  availableDriverDeliveries: Shipment[];
  activeShipment: Shipment | null;
  acceptDelivery: (shipmentId: string) => void;
  toggleOfflineMode: () => void;
  queueStandbyLocation: (payload: {
    lat: number;
    lon: number;
    accuracy: number;
    heading?: number | null;
  }) => void;
  advanceClock: (hours: number) => void;
  advanceShipment: (shipmentId: string, hours: number) => void;
  midRouteDivertShipment: (shipmentId: string) => void;
  buyRescueDeal: (listingId: string, doorstepPin?: string) => void;
  acceptFlashBid: (listingId: string, offer: FlashBidOffer, matchedKg: number, totalGhs: number) => void;
  splitHarvestBatch: (
    listingId: string,
    splits: { exportPct: number; rescuePct: number; processPct: number }
  ) => void;
  recordCustodyHandoff: (
    shipmentId: string,
    payload: {
      fromParty: string;
      toParty: string;
      tempC: number;
      excursionFlag: boolean;
      note: string;
    }
  ) => void;
  toggleExportDoc: (shipmentId: string, docCode: string) => void;
  verifyDoorstepOtp: (shipmentId: string, otp: string) => { ok: boolean; message: string };
  divertToCircular: (listingId?: string, contaminationPassed?: boolean) => void;
  verifyPendingCredit: (creditId: string) => void;
  redeemCircularCredits: (points: number, reward: string) => void;
  retryOfflineAction: (actionId: string) => void;
  resolveOfflineConflict: (actionId: string) => void;
  runSandboxScenario: (scenario: "heatwave_delay" | "glut_surge" | "offline_conflict" | "reset") => void;
  exportPilotEvidenceBundle: () => void;
  methodologyOpen: boolean;
  setMethodologyOpen: (open: boolean) => void;
  offlineDrawerOpen: boolean;
  setOfflineDrawerOpen: (open: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  authModalMode: "closed" | "login" | "register";
  setAuthModalMode: (mode: "closed" | "login" | "register") => void;
  registerAccount: (payload: {
    fullName: string;
    role: UserRole;
    contact: string;
    region: string;
    ghanaPostGps: string;
    password: string;
  }) => Promise<{ ok: boolean; message: string }>;
  loginAccount: (payload: { contact: string; password: string }) => Promise<{
    ok: boolean;
    message: string;
  }>;
  loginDemoAccount: (role: UserRole) => void;
  logoutAccount: () => void;
  sendMarketplaceMessage: (payload: {
    conversationId: string;
    recipientName: string;
    text: string;
    imageUrl?: string;
    listingId?: string;
    cropName?: string;
  }) => void;
  markConversationRead: (conversationId: string) => void;
  submitPurchaseEnquiry: (payload: {
    listingId: string;
    cropName: string;
    farmerName: string;
    quantityKg: number;
    proposedPriceGhs: number;
    note?: string;
  }) => void;
  respondToEnquiry: (enquiryId: string, decision: "accepted" | "declined") => void;
  blockUser: (userName: string, reportReason?: string) => void;
  logCallRecord: (entry: Omit<CallLogEntry, "id" | "timestamp">) => void;
  joinPool: (poolId: string, crates?: number) => void;
  createPool: (payload: {
    title: string;
    poolType: "truckload" | "milk_run";
    corridor: string;
    cropName: string;
    cratesTarget: number;
    pickupWindow: string;
  }) => void;
  reserveBackhaul: (backhaulId: string, crates?: number) => void;
  addListing: (payload: {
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
    shelfLifeTotalHours: number;
    ghanaPostGps: string;
  }) => void;
  toggleExportSplit: (listingId: string) => void;
  submitUssdCheckIn: (raw: string) => { ok: boolean; message: string };
  createShipment: (payload: {
    mode: TransportMode;
    cargoTitle: string;
    cargoWeightKg: number;
    postalCode: string;
    landmarkNote: string;
  }) => void;
  markNotificationsRead: () => void;
  resetDemoState: () => void;
  hydrated: boolean;
  supabaseReady: boolean;
  // Derived KPIs & metrics
  kpis: {
    activeListingsCount: number;
    wasteDivertedTons: number;
    rescueTierCount: number;
    ghgPreventedTons: number;
    totalWaterSavedLiters: number;
    totalRevenueProtectedGhs: number;
    creditBalance: number;
    pendingCredits: number;
    unreadNotifications: number;
  };
  primaryRescueListing: ProduceListing | null;
  toast: ToastMessage | null;
  dismissToast: () => void;
}

const AgriDevContext = createContext<AgriDevContextValue | null>(null);

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function receiptCodeNow() {
  return `AGD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function AgriDevProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AgriDevState>(INITIAL_AGRIDEV_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const [selectedMode, setSelectedMode] = useState<TransportMode>("Road");
  const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [offlineDrawerOpen, setOfflineDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"closed" | "login" | "register">("closed");

  const pushToast = useCallback(
    (title: string, tone: ToastMessage["tone"] = "emerald", detail?: string) => {
      const id = makeId("tst");
      setToast({ id, title, tone, detail });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 4200);
    },
    []
  );

  // Hydrate from localStorage on client mount (strictly enforcing locked account role)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AgriDevState;
        if (parsed && Array.isArray(parsed.listings) && Array.isArray(parsed.shipments)) {
          const allowedRoles: UserRole[] = ["Trader", "Farmer", "Buyer", "Driver"];
          let lockedUser: RegisteredAccount | null = parsed.currentUser ?? null;

          // Cross-check role against stored account record so DevTools edits to userRole cannot switch roles
          if (lockedUser) {
            try {
              const accRaw = window.localStorage.getItem(ACCOUNTS_KEY);
              const accList = accRaw
                ? (JSON.parse(accRaw) as (RegisteredAccount & { password: string })[])
                : [];
              const record = accList.find(
                (a) => a.id === lockedUser!.id || a.contact === lockedUser!.contact
              );
              if (record && allowedRoles.includes(record.role)) {
                lockedUser = {
                  id: record.id,
                  fullName: record.fullName,
                  role: record.role,
                  contact: record.contact,
                  region: record.region,
                  ghanaPostGps: record.ghanaPostGps,
                  createdAt: record.createdAt,
                };
              } else if (!allowedRoles.includes(lockedUser.role)) {
                lockedUser = null;
              }
            } catch {
              // ignore corrupted account cache
            }
          }

          const lockedRole: UserRole =
            lockedUser && allowedRoles.includes(lockedUser.role)
              ? lockedUser.role
              : "Farmer";

          const shipments = parsed.shipments.some((s) => s.id === DRIVER_AVAILABLE_SHIPMENT.id)
            ? parsed.shipments
            : [DRIVER_AVAILABLE_SHIPMENT, ...parsed.shipments];

          // eslint-disable-next-line react-hooks/set-state-in-effect
          setState({
            ...parsed,
            shipments,
            currentUser: lockedUser,
            userRole: lockedRole,
          });
        }
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage quota ignored
    }
  }, [state, hydrated]);

  const queueIfOffline = useCallback(
    (
      prev: AgriDevState,
      type: OfflineQueuedAction["type"],
      summary: string
    ): OfflineQueuedAction[] => {
      if (!prev.isOfflineMode) return prev.offlineQueue;
      return [
        {
          id: makeId("oq"),
          type,
          summary,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          status: "pending",
          retryCount: 0,
        },
        ...prev.offlineQueue,
      ];
    },
    []
  );

  const setSafeActiveSection = useCallback(
    (section: NavSection) => {
      const role = state.currentUser?.role ?? state.userRole;
      if (!isSectionAllowedForRole(role, section)) {
        setActiveSection("dashboard");
        pushToast(
          "Section restricted",
          "amber",
          `Your locked ${role} account cannot access that view.`
        );
        return;
      }
      setActiveSection(section);
    },
    [state.currentUser, state.userRole, pushToast]
  );

  const flushOfflineQueue = useCallback(async (queued: OfflineQueuedAction[]) => {
    if (!queued.length) return;
    const supabase = getSupabaseClient();
    if (!supabase) {
      pushToast("Queue retained", "amber", "Connect Supabase before syncing cached actions.");
      return;
    }

    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;
    if (!accessToken) {
      pushToast("Sign in required", "amber", "Your offline actions remain cached until your account is connected.");
      return;
    }

    try {
      const response = await fetch("/api/sync/offline", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ actions: queued }),
      });
      const result = (await response.json()) as { acceptedIds?: string[]; error?: string };
      if (!response.ok || !result.acceptedIds) {
        throw new Error(result.error || "Offline sync failed.");
      }
      const accepted = new Set(result.acceptedIds);
      setState((prev) => ({
        ...prev,
        offlineQueue: prev.offlineQueue.filter((action) => !accepted.has(action.id)),
        notifications: [
          {
            id: makeId("ntf"),
            title: "Offline Queue Synced",
            body: `${accepted.size} cached action${accepted.size === 1 ? "" : "s"} accepted by AGRIDEV.`,
            severity: "emerald",
            timestamp: "Just now",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      pushToast("Offline queue synced", "emerald", `${accepted.size} action${accepted.size === 1 ? "" : "s"} uploaded successfully.`);
    } catch (error) {
      pushToast("Sync failed", "amber", error instanceof Error ? error.message : "Actions remain safely cached locally.");
    }
  }, [pushToast]);

  const toggleOfflineMode = useCallback(() => {
    setState((prev) => {
      const nextOffline = !prev.isOfflineMode;
      if (!nextOffline && prev.offlineQueue.length > 0) {
        window.setTimeout(() => void flushOfflineQueue(prev.offlineQueue), 0);
        return { ...prev, isOfflineMode: false };
      }
      window.setTimeout(() => {
        pushToast(
          nextOffline ? "Offline Queue Active" : "System Online",
          nextOffline ? "amber" : "emerald",
          nextOffline
            ? "Actions are cached locally in localStorage until reconnected."
            : "Live synchronization restored."
        );
      }, 0);
      return { ...prev, isOfflineMode: nextOffline };
    });
  }, [flushOfflineQueue, pushToast]);

  // Standby telemetry is deliberately local-only. It is allowed only for a
  // signed-in Buyer/Driver who explicitly enabled it, and is never sent to a
  // public or unauthenticated table/API.
  const queueStandbyLocation = useCallback(
    (payload: { lat: number; lon: number; accuracy: number; heading?: number | null }) => {
      setState((prev) => {
        const role = prev.currentUser?.role ?? prev.userRole;
        if (!prev.isOfflineMode || !prev.currentUser || !["Buyer", "Driver"].includes(role)) {
          return prev;
        }
        return {
          ...prev,
          offlineQueue: [
            {
              id: makeId("loc"),
              type: "STANDBY_LOCATION",
              summary: `${role} standby location cached locally`,
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              status: "pending",
              retryCount: 0,
              payload,
            },
            ...prev.offlineQueue,
          ],
        };
      });
    },
    []
  );

  const advanceClock = useCallback(
    (hours: number) => {
      setState((prev) => {
        const nextOffset = prev.clockOffsetHours + hours;
        const newlyTriggered: string[] = [];
        const updatedListings = prev.listings.map((item) => {
          if (item.status !== "fresh") return item;
          const before = computePerishability(item, prev.clockOffsetHours);
          const after = computePerishability(item, nextOffset);
          if (!before.isRescueTier && after.isRescueTier) {
            newlyTriggered.push(`${item.batchCode} ${item.cropName}`);
            return { ...item, status: "rescue_tier" as const };
          }
          return item;
        });

        const newNotifications =
          newlyTriggered.length > 0
            ? [
                {
                  id: makeId("ntf"),
                  title: `Auto Rescue-Tier (-30%): ${newlyTriggered.length} batch${newlyTriggered.length > 1 ? "es" : ""}`,
                  body: `${newlyTriggered.join(", ")} crossed 70% elapsed shelf life.`,
                  severity: "amber" as const,
                  timestamp: "Just now",
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications;

        window.setTimeout(() => {
          pushToast(
            `Clock advanced +${hours}h (Sim: +${nextOffset}h)`,
            newlyTriggered.length > 0 ? "amber" : "blue",
            newlyTriggered.length > 0
              ? `${newlyTriggered.length} batch(es) auto-discounted -30% to Rescue Tier.`
              : "Perishability timers updated across all active lots."
          );
        }, 0);

        return {
          ...prev,
          clockOffsetHours: nextOffset,
          listings: updatedListings,
          notifications: newNotifications,
        };
      });
    },
    [pushToast]
  );

  // Real-time 1-minute wall-clock ticker for perishability countdowns
  useEffect(() => {
    if (!hydrated) return;
    const id = window.setInterval(() => {
      setState((prev) => {
        const nextOffset = prev.clockOffsetHours + 1 / 60;
        const updatedListings = prev.listings.map((item) => {
          if (item.status !== "fresh") return item;
          const after = computePerishability(item, nextOffset);
          return after.isRescueTier ? { ...item, status: "rescue_tier" as const } : item;
        });
        return {
          ...prev,
          clockOffsetHours: nextOffset,
          listings: updatedListings,
        };
      });
    }, 60_000);
    return () => window.clearInterval(id);
  }, [hydrated]);

  const advanceShipment = useCallback((shipmentId: string, hours: number) => {
    setState((prev) => {
      const shipments = prev.shipments.map((s) => {
        if (s.id !== shipmentId || s.status === "delivered") return s;
        const kmDelta = s.speedKmh * hours;
        const completed = Math.min(s.distanceTotalKm, s.distanceCompletedKm + kmDelta);
        const progressPct = Math.min(100, Math.round((completed / s.distanceTotalKm) * 100));
        const remainingKm = Math.max(0, s.distanceTotalKm - completed);
        const etaHours = Number((remainingKm / Math.max(1, s.speedKmh)).toFixed(1));
        const remainingShelfLifeHours = Math.max(0, Number((s.remainingShelfLifeHours - hours).toFixed(1)));
        const stageIndex =
          progressPct >= 100 ? 4 : progressPct >= 82 ? 3 : progressPct >= 28 ? 2 : progressPct >= 10 ? 1 : 0;

        const completedCount = Math.max(
          1,
          Math.min(s.waypoints.length, Math.ceil((progressPct / 100) * s.waypoints.length))
        );
        const waypoints = s.waypoints.map((wp, idx) =>
          idx < completedCount
            ? {
                ...wp,
                completed: true,
                checkedInAt: wp.checkedInAt || "Live GPS",
                checkinSource: wp.checkinSource || ("gps" as const),
              }
            : wp
        );

        const nextWp = waypoints.find((w) => !w.completed) ?? waypoints[waypoints.length - 1];
        const prevWp = waypoints[Math.max(0, completedCount - 1)];
        const isAtRisk = progressPct < 100 && etaHours > remainingShelfLifeHours * 0.85;

        return {
          ...s,
          distanceCompletedKm: Math.round(completed),
          progressPct,
          etaHours,
          remainingShelfLifeHours,
          stageIndex,
          waypoints,
          nextWaypoint: nextWp.label,
          currentSegment:
            progressPct >= 100
              ? `Delivered at ${s.destinationName}`
              : `${prevWp.label} → ${nextWp.label}`,
          status:
            progressPct >= 100
              ? ("delivered" as const)
              : isAtRisk
                ? ("at_risk" as const)
                : s.status === "diverted"
                  ? ("diverted" as const)
                  : ("in_transit" as const),
        };
      });
      return { ...prev, shipments };
    });
  }, []);

  const midRouteDivertShipment = useCallback(
    (shipmentId: string) => {
      setState((prev) => {
        const target = prev.shipments.find((s) => s.id === shipmentId);
        if (!target) return prev;
        const rescueWeight = Math.round(target.cargoWeightKg * 0.35);
        const impact = computeImpactMetrics("tomatoes", rescueWeight, rescueWeight * 4.2);
        const receiptCode = receiptCodeNow();
        const divertHub = target.nextWaypoint || "Nearest Hub";

        window.setTimeout(() => {
          pushToast(
            `Mid-route rescue triggered for ${target.trackingCode}`,
            "emerald",
            `Diverted ${rescueWeight} kg to ${divertHub}. Receipt ${receiptCode} issued.`
          );
        }, 0);

        return {
          ...prev,
          shipments: prev.shipments.map((s) =>
            s.id === shipmentId
              ? {
                  ...s,
                  status: "diverted" as const,
                  currentSegment: `Intercepted · Diverted to ${divertHub}`,
                  remainingShelfLifeHours: Number((s.remainingShelfLifeHours + 4).toFixed(1)),
                }
              : s
          ),
          impactLedger: [
            {
              id: makeId("imp"),
              receiptCode,
              eventType: "mid_route_divert",
              cropName: target.cargoTitle,
              destination: `${divertHub} Rescue Vendors`,
              ...impact,
              recordedByRole: prev.userRole,
              timestamp: new Date().toISOString(),
            },
            ...prev.impactLedger,
          ],
          offlineQueue: queueIfOffline(
            prev,
            "MID_ROUTE_DIVERT",
            `Mid-route rescue ${target.trackingCode} (${rescueWeight} kg)`
          ),
        };
      });
    },
    [pushToast, queueIfOffline]
  );

  const buyRescueDeal = useCallback(
    (listingId: string, doorstepPin?: string) => {
      setState((prev) => {
        const listing = prev.listings.find((l) => l.id === listingId);
        if (!listing || listing.status === "rescued" || listing.status === "diverted") return prev;

        const snap = computePerishability(listing, prev.clockOffsetHours);
        const impact = computeImpactMetrics(
          listing.cropKey,
          listing.weightKg,
          snap.effectivePriceGhs
        );
        const receiptCode = receiptCodeNow();
        const destination = doorstepPin
          ? `Doorstep Pin ${doorstepPin.toUpperCase()}`
          : `${listing.marketLocation} (${listing.ghanaPostGps})`;

        window.setTimeout(() => {
          pushToast(
            `Rescued ${listing.cropName}`,
            "emerald",
            `${listing.weightKg} kg saved · ${impact.co2ePreventedKg} kg CO₂e prevented · ${receiptCode}`
          );
        }, 0);

        return {
          ...prev,
          listings: prev.listings.map((l) =>
            l.id === listingId ? { ...l, status: "rescued" as const } : l
          ),
          impactLedger: [
            {
              id: makeId("imp"),
              receiptCode,
              eventType: "rescue_deal",
              cropName: listing.cropName,
              destination,
              ...impact,
              recordedByRole: prev.userRole,
              timestamp: new Date().toISOString(),
            },
            ...prev.impactLedger,
          ],
          notifications: [
            {
              id: makeId("ntf"),
              title: "Rescue Deal Confirmed",
              body: `${listing.batchCode} (${listing.weightKg} kg) claimed for GH₵${snap.effectivePriceGhs}.`,
              severity: "emerald",
              timestamp: "Just now",
              read: false,
            },
            ...prev.notifications,
          ],
          offlineQueue: queueIfOffline(
            prev,
            "RESCUE_DEAL",
            `Rescue ${listing.batchCode} (${listing.weightKg} kg)`
          ),
        };
      });
    },
    [pushToast, queueIfOffline]
  );

  const divertToCircular = useCallback(
    (listingId?: string, contaminationPassed = true) => {
      if (!contaminationPassed) {
        pushToast(
          "Contamination Gate Blocked",
          "rose",
          "Load failed intake check (plastic/metal/leachate). Points NOT awarded."
        );
        return;
      }

      setState((prev) => {
        const listing = listingId
          ? prev.listings.find((l) => l.id === listingId)
          : prev.listings.find(
              (l) => l.grade === "Grade-C" && l.status !== "diverted" && l.status !== "rescued"
            );

        const weightKg = listing ? listing.weightKg : 65;
        const cropKey: CropKey = listing ? listing.cropKey : "tomatoes";
        const cropName = listing ? listing.cropName : "Mixed Grade-C Produce";
        const protectedRev = listing ? Number((listing.basePriceGhs * 0.45).toFixed(2)) : 185;
        const impact = computeImpactMetrics(cropKey, weightKg, protectedRev);
        const receiptCode = receiptCodeNow();
        const batchId = listing?.batchCode ?? "AG-C-MIX";
        const receiptHash = computeReceiptHashSync(`${receiptCode}|${batchId}|${weightKg}|${FACTOR_VERSION}`);

        window.setTimeout(() => {
          pushToast(
            "+50 Circular Credits (Pending Intake Verify)",
            "emerald",
            `Diverted ${weightKg} kg ${cropName} to BSF / Compost. Verify at hub to unlock.`
          );
        }, 0);

        return {
          ...prev,
          listings: listing
            ? prev.listings.map((l) =>
                l.id === listing.id ? { ...l, status: "diverted" as const } : l
              )
            : prev.listings,
          creditEntries: [
            {
              id: makeId("crd"),
              entryType: "earn",
              points: 50,
              description: `Diverted ${weightKg} kg ${cropName} to BSF / Compost`,
              partnerFacility: "BioLoop Accra BSF Farm",
              timestamp: new Date().toISOString(),
              status: "pending",
              contaminationPassed: true,
            },
            ...prev.creditEntries,
          ],
          impactLedger: [
            {
              id: makeId("imp"),
              receiptCode,
              eventType: "grade_c_circular",
              cropName,
              destination: "BioLoop Accra BSF / Compost",
              ...impact,
              recordedByRole: prev.userRole,
              timestamp: new Date().toISOString(),
              batchId,
              custodyCount: 2,
              factorVersion: FACTOR_VERSION,
              receiptHash,
            },
            ...prev.impactLedger,
          ],
          offlineQueue: queueIfOffline(
            prev,
            "DIVERT_GRADE_C",
            `BSF/Compost divert: ${cropName} (${weightKg} kg)`
          ),
        };
      });
    },
    [pushToast, queueIfOffline]
  );

  const verifyPendingCredit = useCallback(
    (creditId: string) => {
      setState((prev) => ({
        ...prev,
        creditEntries: prev.creditEntries.map((c) =>
          c.id === creditId ? { ...c, status: "verified" as const } : c
        ),
      }));
      pushToast("Circular Credits Verified", "emerald", "Points added to spendable wallet.");
    },
    [pushToast]
  );

  const redeemCircularCredits = useCallback(
    (points: number, reward: string) => {
      setState((prev) => {
        const balance = prev.creditEntries.reduce((sum, e) => sum + e.points, 0);
        if (balance < points) {
          window.setTimeout(() => {
            pushToast("Not enough Circular Credits", "amber", `Need ${points} pts, current balance is ${balance} pts.`);
          }, 0);
          return prev;
        }
        window.setTimeout(() => {
          pushToast("Reward Redeemed", "emerald", `${reward} (-${points} pts)`);
        }, 0);
        return {
          ...prev,
          creditEntries: [
            {
              id: makeId("crd"),
              entryType: "redeem",
              points: -points,
              description: reward,
              partnerFacility: "AGRIDEV Madina Bay",
              timestamp: new Date().toISOString(),
            },
            ...prev.creditEntries,
          ],
        };
      });
    },
    [pushToast]
  );

  const joinPool = useCallback(
    (poolId: string, crates = 2) => {
      setState((prev) => {
        const pool = prev.pools.find((p) => p.id === poolId);
        if (!pool) return prev;
        const nextFilled = Math.min(pool.cratesTarget, pool.cratesFilled + crates);
        const reachedTarget = nextFilled >= pool.cratesTarget;
        window.setTimeout(() => {
          pushToast(
            reachedTarget ? `Pool ${pool.poolCode} Full — Ready to Dispatch!` : `Added ${crates} crates to ${pool.poolCode}`,
            "blue",
            `${nextFilled} / ${pool.cratesTarget} crates pooled.`
          );
        }, 0);
        return {
          ...prev,
          pools: prev.pools.map((p) =>
            p.id === poolId
              ? {
                  ...p,
                  cratesFilled: nextFilled,
                  contributorCount: p.contributorCount + 1,
                  status: reachedTarget ? ("dispatched" as const) : p.status,
                }
              : p
          ),
          offlineQueue: queueIfOffline(
            prev,
            "JOIN_POOL",
            `Joined ${pool.poolCode} (+${crates} crates)`
          ),
        };
      });
    },
    [pushToast, queueIfOffline]
  );

  const createPool = useCallback(
    (payload: {
      title: string;
      poolType: "truckload" | "milk_run";
      corridor: string;
      cropName: string;
      cratesTarget: number;
      pickupWindow: string;
    }) => {
      setState((prev) => {
        const code = `PL-${Math.floor(210 + Math.random() * 780)}`;
        window.setTimeout(() => {
          pushToast(`Created Cooperative Pool ${code}`, "blue", payload.title);
        }, 0);
        return {
          ...prev,
          pools: [
            {
              id: makeId("pool"),
              poolCode: code,
              title: payload.title,
              poolType: payload.poolType,
              corridor: payload.corridor,
              cropName: payload.cropName,
              cratesFilled: 2,
              cratesTarget: payload.cratesTarget,
              pickupWindow: payload.pickupWindow,
              radiusKm: payload.poolType === "milk_run" ? 2 : 12,
              contributorCount: 1,
              status: "open",
            },
            ...prev.pools,
          ],
          offlineQueue: queueIfOffline(prev, "CREATE_POOL", `Created pool ${code}`),
        };
      });
    },
    [pushToast, queueIfOffline]
  );

  const reserveBackhaul = useCallback(
    (backhaulId: string, crates = 10) => {
      setState((prev) => {
        const load = prev.backhaulLoads.find((b) => b.id === backhaulId);
        if (!load) return prev;
        const nextReserved = Math.min(load.crateCapacity, load.cratesReserved + crates);
        window.setTimeout(() => {
          pushToast(
            `Reserved ${crates} empty crate slots`,
            "emerald",
            `${load.carrierName} (${load.route})`
          );
        }, 0);
        return {
          ...prev,
          backhaulLoads: prev.backhaulLoads.map((b) =>
            b.id === backhaulId
              ? {
                  ...b,
                  cratesReserved: nextReserved,
                  status: nextReserved >= b.crateCapacity ? ("full" as const) : b.status,
                }
              : b
          ),
        };
      });
    },
    [pushToast]
  );

  const addListing = useCallback(
    (payload: {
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
      shelfLifeTotalHours: number;
      ghanaPostGps: string;
    }) => {
      setState((prev) => {
        const batchCode = `AG-B${Math.floor(200 + Math.random() * 790)}`;
        const newListing: ProduceListing = {
          id: makeId("lst"),
          batchCode,
          ...payload,
          rescueDiscountPct: 30,
          elapsedHours: 2,
          exportRejectSplit: false,
          status: payload.grade === "Grade-C" ? "rescue_tier" : "fresh",
        };
        window.setTimeout(() => {
          pushToast(`Logged batch ${batchCode}`, "emerald", `${payload.cropName} (${payload.weightKg} kg) added.`);
        }, 0);
        return {
          ...prev,
          listings: [newListing, ...prev.listings],
          offlineQueue: queueIfOffline(
            prev,
            "CREATE_LISTING",
            `Logged ${batchCode} ${payload.cropName}`
          ),
        };
      });
    },
    [pushToast, queueIfOffline]
  );

  const toggleExportSplit = useCallback(
    (listingId: string) => {
      setState((prev) => ({
        ...prev,
        listings: prev.listings.map((l) =>
          l.id === listingId ? { ...l, exportRejectSplit: !l.exportRejectSplit } : l
        ),
      }));
      pushToast("Updated Export-Reject Local Rescue Split", "blue");
    },
    [pushToast]
  );

  const submitUssdCheckIn = useCallback(
    (raw: string): { ok: boolean; message: string } => {
      const parsed = parseUssdCheckIn(raw);
      if (!parsed.valid || !parsed.shipmentCode || !parsed.waypointCode) {
        return { ok: false, message: parsed.error || "Invalid USSD code" };
      }

      const normalizedCode = parsed.shipmentCode.startsWith("#")
        ? parsed.shipmentCode
        : `#${parsed.shipmentCode}`;
      const matchShipment = state.shipments.find(
        (s) =>
          s.trackingCode.toUpperCase() === normalizedCode &&
          isUserPartyToShipment(s, state.currentUser)
      );
      if (!matchShipment) {
        return {
          ok: false,
          message: `Access denied or shipment ${normalizedCode} is not assigned to your account.`,
        };
      }

      const wpIndex = matchShipment.waypoints.findIndex(
        (w) => w.code.toUpperCase() === parsed.waypointCode
      );
      if (wpIndex === -1) {
        return {
          ok: false,
          message: `Waypoint ${parsed.waypointCode} invalid. Options: ${matchShipment.waypoints
            .map((w) => w.code)
            .join(", ")}`,
        };
      }

      const wpLabel = matchShipment.waypoints[wpIndex].label;
      setState((prev) => ({
        ...prev,
        shipments: prev.shipments.map((s) => {
          if (s.id !== matchShipment.id) return s;
          const waypoints = s.waypoints.map((w, i) =>
            i <= wpIndex
              ? {
                  ...w,
                  completed: true,
                  checkedInAt: i === wpIndex ? "USSD Just now" : w.checkedInAt || "Passed",
                  checkinSource: i === wpIndex ? ("ussd" as const) : w.checkinSource || ("gps" as const),
                }
              : w
          );
          const progressPct = Math.round(((wpIndex + 1) / waypoints.length) * 100);
          const nextWp = waypoints[wpIndex + 1] ?? waypoints[wpIndex];
          return {
            ...s,
            waypoints,
            progressPct,
            distanceCompletedKm: Math.round((progressPct / 100) * s.distanceTotalKm),
            nextWaypoint: nextWp.label,
            currentSegment: `USSD Verified at ${wpLabel} -> ${nextWp.label}`,
            stageIndex: Math.min(4, Math.max(s.stageIndex, Math.floor((progressPct / 100) * 4))),
          };
        }),
        notifications: [
          {
            id: makeId("ntf"),
            title: "USSD Check-In Received",
            body: `${normalizedCode} verified at ${wpLabel} via ${raw.toUpperCase()}.`,
            severity: "blue",
            timestamp: "Just now",
            read: false,
          },
          ...prev.notifications,
        ],
        offlineQueue: queueIfOffline(prev, "USSD_CHECKIN", `${raw.toUpperCase()} verified`),
      }));

      pushToast("USSD Waypoint Verified", "blue", `${normalizedCode} checked in at ${wpLabel}.`);
      return {
        ok: true,
        message: `OK: ${normalizedCode} logged at ${wpLabel} (${parsed.waypointCode}). SMS Flash-Rescue check complete.`,
      };
    },
    [state.shipments, state.currentUser, pushToast, queueIfOffline]
  );

  const createShipment = useCallback(
    (payload: {
      mode: TransportMode;
      cargoTitle: string;
      cargoWeightKg: number;
      postalCode: string;
      landmarkNote: string;
    }) => {
      const quote = estimateDoorstepQuote(
        payload.postalCode,
        payload.cargoWeightKg,
        payload.mode
      );
      const spec = MODE_SPECS[payload.mode];
      const num = Math.floor(500 + Math.random() * 480);
      const trackingCode = `#AG-${num}`;

      const waypoints =
        payload.mode === "Road"
          ? [
              { code: "TML", label: "Tamale", lat: 9.4034, lon: -0.8424, completed: true, checkedInAt: "Just now", checkinSource: "gps" as const },
              { code: "KUM", label: "Kumasi", lat: 6.6885, lon: -1.6244, completed: false },
              { code: "ELG", label: quote.destinationLabel, lat: 5.635, lon: -0.155, completed: false },
            ]
          : payload.mode === "Sea"
            ? [
                { code: "TEM", label: "Tema Port", lat: 5.62, lon: 0.0, completed: true, checkedInAt: "Just now", checkinSource: "gps" as const },
                { code: "DAK", label: "Off Dakar", lat: 14.7, lon: -20.5, completed: false },
                { code: "RTM", label: quote.destinationLabel, lat: 51.9244, lon: 4.4777, completed: false },
              ]
            : [
                { code: "ACC", label: "Kotoka (ACC)", lat: 5.6052, lon: -0.1668, completed: true, checkedInAt: "Just now", checkinSource: "gps" as const },
                { code: "ALG", label: "Algiers FIR", lat: 36.75, lon: 3.05, completed: false },
                { code: "LHR", label: quote.destinationLabel, lat: 51.47, lon: -0.4543, completed: false },
              ];

      const ownerId = state.currentUser?.id;
      const ownerRole = state.currentUser?.role ?? state.userRole;
      const newShipment: Shipment = {
        id: makeId("shp"),
        trackingCode,
        mode: payload.mode,
        cargoTitle: payload.cargoTitle,
        cargoWeightKg: payload.cargoWeightKg,
        originName: waypoints[0].label,
        destinationName: quote.destinationLabel,
        destinationPostalCode: payload.postalCode.toUpperCase() || spec.samplePostal,
        currentSegment: `Dispatched from ${waypoints[0].label}`,
        nextWaypoint: waypoints[1].label,
        etaHours: quote.etaHours,
        remainingShelfLifeHours: CROP_FAO_FACTORS.tomatoes.defaultShelfLifeHours,
        avgTempC: payload.mode === "Road" ? 16 : 11,
        delayHours: 0,
        excursionCount: 0,
        doorstepOtp: String(Math.floor(1000 + Math.random() * 9000)),
        otpVerified: false,
        milkRunStopCount: payload.mode === "Road" ? 3 : 1,
        speedKmh: spec.avgSpeedKmh,
        distanceTotalKm: quote.distanceKm,
        distanceCompletedKm: Math.round(quote.distanceKm * 0.08),
        carbonIntensityKgCo2ePerTkm: spec.carbonIntensityKgPerTkm,
        stageIndex: 1,
        progressPct: 8,
        status: "in_transit",
        landmarkNote: payload.landmarkNote || "Standard doorstep handover",
        waypoints,
        farmerId: ownerRole === "Farmer" ? ownerId : undefined,
        driverId: ownerRole === "Driver" ? ownerId : undefined,
        buyerId: ownerRole === "Buyer" ? ownerId : undefined,
        traderId: ownerRole === "Trader" ? ownerId : undefined,
        custodyEvents: [
          {
            id: makeId("cst"),
            fromParty: "Origin Consolidation Hub",
            toParty: `${payload.mode} Carrier (${trackingCode})`,
            tempC: payload.mode === "Road" ? 14 : 11,
            excursionFlag: false,
            note: "Initial seal & digital address verified",
            timestamp: "Just now",
          },
        ],
        exportDocs:
          payload.mode !== "Road"
            ? [
                { code: "PHYTO", label: "Phytosanitary Certificate", completed: true, updatedAt: "Just now" },
                { code: "COO", label: "Certificate of Origin", completed: true, updatedAt: "Just now" },
                { code: "CUSTOMS", label: "Destination Pre-Arrival Notice", completed: false },
              ]
            : undefined,
      };

      setState((prev) => ({
        ...prev,
        shipments: [newShipment, ...prev.shipments],
        offlineQueue: queueIfOffline(
          prev,
          "CREATE_SHIPMENT",
          `Created ${trackingCode} (${payload.mode}) to ${quote.destinationLabel}`
        ),
      }));
      setSelectedMode(payload.mode);
      pushToast(`Shipment ${trackingCode} Created`, "blue", `${payload.mode} escrow route to ${quote.destinationLabel}.`);
    },
    [state.currentUser, state.userRole, pushToast, queueIfOffline]
  );

  const acceptFlashBid = useCallback(
    (listingId: string, offer: FlashBidOffer, matchedKg: number, totalGhs: number) => {
      setState((prev) => {
        const listing = prev.listings.find((l) => l.id === listingId);
        if (!listing || listing.status === "rescued" || listing.status === "diverted") return prev;

        const impact = computeImpactMetrics(listing.cropKey, matchedKg, totalGhs);
        const receiptCode = receiptCodeNow();
        const receiptHash = computeReceiptHashSync(
          `${receiptCode}|${listing.batchCode}|${matchedKg}|${FACTOR_VERSION}`
        );

        window.setTimeout(() => {
          pushToast(
            `Flash-Bid Matched: ${offer.buyerName}`,
            "emerald",
            `${matchedKg} kg sold for GH₵${totalGhs} before Rescue markdown.`
          );
        }, 0);

        return {
          ...prev,
          listings: prev.listings.map((l) =>
            l.id === listingId ? { ...l, status: "rescued" as const } : l
          ),
          impactLedger: [
            {
              id: makeId("imp"),
              receiptCode,
              eventType: "flash_bid",
              cropName: listing.cropName,
              destination: `${offer.buyerName} (${offer.ghanaPostGps})`,
              ...impact,
              recordedByRole: prev.userRole,
              timestamp: new Date().toISOString(),
              batchId: listing.batchCode,
              custodyCount: 2,
              factorVersion: FACTOR_VERSION,
              receiptHash,
            },
            ...prev.impactLedger,
          ],
          offlineQueue: queueIfOffline(
            prev,
            "FLASH_BID",
            `Flash-Bid ${listing.batchCode} -> ${offer.buyerName}`
          ),
        };
      });
    },
    [pushToast, queueIfOffline]
  );

  const splitHarvestBatch = useCallback(
    (
      listingId: string,
      splits: { exportPct: number; rescuePct: number; processPct: number }
    ) => {
      setState((prev) => {
        const parent = prev.listings.find((l) => l.id === listingId);
        if (!parent) return prev;
        const total = splits.exportPct + splits.rescuePct + splits.processPct;
        if (total <= 0) return prev;

        const eKg = Math.round((parent.weightKg * splits.exportPct) / total);
        const rKg = Math.round((parent.weightKg * splits.rescuePct) / total);
        const pKg = Math.max(1, parent.weightKg - eKg - rKg);

        const children: ProduceListing[] = [];
        if (eKg > 0) {
          children.push({
            ...parent,
            id: makeId("lst"),
            batchCode: `${parent.batchCode}-EXP`,
            cropName: `${parent.cropName.split(" (")[0]} (Grade-A Export)`,
            grade: "Grade-A",
            weightKg: eKg,
            crateCount: Math.max(1, Math.round(eKg / 20)),
            basePriceGhs: Math.round((parent.basePriceGhs * eKg) / parent.weightKg),
            harvestBatchId: parent.batchCode,
            status: "fresh",
          });
        }
        if (rKg > 0) {
          children.push({
            ...parent,
            id: makeId("lst"),
            batchCode: `${parent.batchCode}-RSC`,
            cropName: `${parent.cropName.split(" (")[0]} (Grade-B Local Rescue)`,
            grade: "Grade-B",
            weightKg: rKg,
            crateCount: Math.max(1, Math.round(rKg / 20)),
            basePriceGhs: Math.round((parent.basePriceGhs * 0.85 * rKg) / parent.weightKg),
            harvestBatchId: parent.batchCode,
            status: "rescue_tier",
          });
        }
        if (pKg > 0) {
          children.push({
            ...parent,
            id: makeId("lst"),
            batchCode: `${parent.batchCode}-PRC`,
            cropName: `${parent.cropName.split(" (")[0]} (Grade-C Processing)`,
            grade: "Grade-C",
            weightKg: pKg,
            crateCount: Math.max(1, Math.round(pKg / 20)),
            basePriceGhs: Math.round((parent.basePriceGhs * 0.55 * pKg) / parent.weightKg),
            harvestBatchId: parent.batchCode,
            status: "rescue_tier",
          });
        }

        window.setTimeout(() => {
          pushToast(
            `Split ${parent.batchCode} into ${children.length} grade lots`,
            "blue",
            `Export ${eKg} kg · Local Rescue ${rKg} kg · Processing ${pKg} kg`
          );
        }, 0);

        return {
          ...prev,
          listings: [
            ...children,
            ...prev.listings.filter((l) => l.id !== listingId),
          ],
        };
      });
    },
    [pushToast]
  );

  const recordCustodyHandoff = useCallback(
    (
      shipmentId: string,
      payload: {
        fromParty: string;
        toParty: string;
        tempC: number;
        excursionFlag: boolean;
        note: string;
      }
    ) => {
      setState((prev) => ({
        ...prev,
        shipments: prev.shipments.map((s) => {
          if (s.id !== shipmentId) return s;
          const nextEvents = [
            {
              id: makeId("cst"),
              ...payload,
              timestamp: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            },
            ...(s.custodyEvents ?? []),
          ];
          return {
            ...s,
            avgTempC: payload.tempC,
            excursionCount: (s.excursionCount ?? 0) + (payload.excursionFlag ? 1 : 0),
            custodyEvents: nextEvents,
          };
        }),
        offlineQueue: queueIfOffline(
          prev,
          "CUSTODY_SCAN",
          `Custody: ${payload.fromParty} -> ${payload.toParty} (${payload.tempC}°C)`
        ),
      }));
      pushToast(
        payload.excursionFlag ? "Custody Scan Logged (Excursion Flag)" : "Custody Handoff Verified",
        payload.excursionFlag ? "amber" : "emerald",
        `${payload.fromParty} → ${payload.toParty} at ${payload.tempC}°C`
      );
    },
    [pushToast, queueIfOffline]
  );

  const toggleExportDoc = useCallback(
    (shipmentId: string, docCode: string) => {
      setState((prev) => ({
        ...prev,
        shipments: prev.shipments.map((s) => {
          if (s.id !== shipmentId || !s.exportDocs) return s;
          return {
            ...s,
            exportDocs: s.exportDocs.map((d) =>
              d.code === docCode
                ? {
                    ...d,
                    completed: !d.completed,
                    updatedAt: !d.completed ? "Verified" : undefined,
                  }
                : d
            ),
          };
        }),
      }));
      pushToast(`Updated ${docCode} milestone`, "blue");
    },
    [pushToast]
  );

  const verifyDoorstepOtp = useCallback(
    (shipmentId: string, otp: string): { ok: boolean; message: string } => {
      const target = state.shipments.find(
        (s) => s.id === shipmentId && isUserPartyToShipment(s, state.currentUser)
      );
      if (!target) return { ok: false, message: "Access denied: delivery not assigned to your account." };
      const expected = target.doorstepOtp ?? "4829";
      if (otp.trim() !== expected) {
        return {
          ok: false,
          message: `OTP mismatch. Ask buyer for the 4-digit PIN (demo: ${expected}).`,
        };
      }
      setState((prev) => ({
        ...prev,
        shipments: prev.shipments.map((s) =>
          s.id === shipmentId
            ? {
                ...s,
                otpVerified: true,
                status: "delivered" as const,
                progressPct: 100,
                stageIndex: 4,
              }
            : s
        ),
      }));
      pushToast(
        `Doorstep OTP Verified (${target.trackingCode})`,
        "emerald",
        "Escrow funds released to farmer & driver."
      );
      return { ok: true, message: `OTP ${expected} confirmed. Escrow released!` };
    },
    [state.shipments, state.currentUser, pushToast]
  );

  const retryOfflineAction = useCallback(
    (actionId: string) => {
      setState((prev) => {
        const target = prev.offlineQueue.find((q) => q.id === actionId);
        if (!target) return prev;
        if (target.status === "conflict") {
          window.setTimeout(() => {
            pushToast("Sync conflict detected", "amber", "Use 'Resolve Local' to merge.");
          }, 0);
          return prev;
        }
        window.setTimeout(() => {
          pushToast("Synced queued item", "emerald", target.summary);
        }, 0);
        return {
          ...prev,
          offlineQueue: prev.offlineQueue.filter((q) => q.id !== actionId),
        };
      });
    },
    [pushToast]
  );

  const resolveOfflineConflict = useCallback(
    (actionId: string) => {
      setState((prev) => ({
        ...prev,
        offlineQueue: prev.offlineQueue.filter((q) => q.id !== actionId),
      }));
      pushToast("Conflict resolved & synced", "emerald", "Merged using latest field timestamp.");
    },
    [pushToast]
  );

  const runSandboxScenario = useCallback(
    (scenario: "heatwave_delay" | "glut_surge" | "offline_conflict" | "reset") => {
      if (scenario === "reset") {
        setState(INITIAL_AGRIDEV_STATE);
        if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
        pushToast("Sandbox Reset", "blue", "Restored clean Earth Prize baseline.");
        return;
      }

      if (scenario === "heatwave_delay") {
        setState((prev) => ({
          ...prev,
          sandboxScenario: "34°C Heatwave + 3.5h Nkawkaw Delay",
          clockOffsetHours: prev.clockOffsetHours + 4,
          shipments: prev.shipments.map((s) =>
            s.mode === "Road"
              ? {
                  ...s,
                  avgTempC: 31,
                  delayHours: 3.5,
                  excursionCount: (s.excursionCount ?? 0) + 2,
                  status: "at_risk" as const,
                  currentSegment: "Delayed at Nkawkaw (31°C thermal excursion)",
                }
              : s
          ),
        }));
        pushToast(
          "Sandbox: Heatwave + 3.5h Highway Delay",
          "amber",
          "Road shipment #AG-482 flagged at risk — check Diversion Calculator!"
        );
      } else if (scenario === "glut_surge") {
        setState((prev) => ({
          ...prev,
          sandboxScenario: "Madina Afternoon Tomato Glut Surge",
          markets: prev.markets.map((m) =>
            m.id === "mkt-madina" || m.id === "mkt-agbo"
              ? {
                  ...m,
                  cratesAvailable: m.cratesAvailable + 95,
                  rescueTierRatioPct: Math.min(68, m.rescueTierRatioPct + 18),
                  glutLevel: "High" as const,
                }
              : m
          ),
        }));
        pushToast(
          "Sandbox: Madina Glut Surge",
          "amber",
          "+95 crates incoming — Early-Warning alerts active on Market Heatmap."
        );
      } else if (scenario === "offline_conflict") {
        setState((prev) => ({
          ...prev,
          isOfflineMode: true,
          sandboxScenario: "Offline Queue + Sync Conflict",
          offlineQueue: [
            {
              id: makeId("oq"),
              type: "RESCUE_DEAL",
              summary: "Claim AG-B101 (180 kg Tomatoes) at Madina",
              timestamp: "Now",
              status: "conflict",
              retryCount: 2,
              errorNote: "Batch partially claimed by another vendor while offline",
            },
            {
              id: makeId("oq"),
              type: "USSD_CHECKIN",
              summary: "*713*AG-482*NKW# highway check-in",
              timestamp: "Now",
              status: "pending",
              retryCount: 0,
            },
            ...prev.offlineQueue,
          ],
        }));
        setOfflineDrawerOpen(true);
        pushToast("Sandbox: Offline Conflict", "amber", "Inspect and resolve in the Offline Queue drawer.");
      }
    },
    [pushToast]
  );

  const exportPilotEvidenceBundle = useCallback(() => {
    const csvHeader =
      "receipt_code,batch_id,event_type,crop_name,destination,food_diverted_kg,co2e_prevented_kg,water_saved_liters,revenue_protected_ghs,factor_version,receipt_hash,timestamp";
    const csvRows = state.impactLedger.map((e) =>
      [
        e.receiptCode,
        e.batchId ?? "N/A",
        e.eventType,
        `"${e.cropName}"`,
        `"${e.destination}"`,
        e.foodDivertedKg,
        e.co2ePreventedKg,
        e.waterSavedLiters,
        e.revenueProtectedGhs,
        e.factorVersion ?? FACTOR_VERSION,
        e.receiptHash ?? computeReceiptHashSync(`${e.receiptCode}|${e.foodDivertedKg}`),
        e.timestamp,
      ].join(",")
    );

    const bundle = {
      bundleVersion: "AGRIDEV-PILOT-EVIDENCE-v1",
      factorVersion: FACTOR_VERSION,
      generatedAt: new Date().toISOString(),
      summaryMetrics: {
        activeListings: state.baseStats.baseActiveListingsOffset + state.listings.length,
        wasteDivertedTons: Number(
          (
            state.baseStats.baseWasteDivertedTonsOffset +
            state.impactLedger.reduce((s, e) => s + e.foodDivertedKg, 0) / 1000
          ).toFixed(2)
        ),
        ghgPreventedTonsCo2e: Number(
          (
            state.baseStats.baseGhgPreventedTonsOffset +
            state.impactLedger.reduce((s, e) => s + e.co2ePreventedKg, 0) / 1000
          ).toFixed(2)
        ),
        waterSavedLiters: state.impactLedger.reduce((s, e) => s + e.waterSavedLiters, 0),
        revenueProtectedGhs: state.impactLedger.reduce((s, e) => s + e.revenueProtectedGhs, 0),
      },
      custodySummary: state.shipments
        .filter((s) => isUserPartyToShipment(s, state.currentUser))
        .map((s) => ({
          trackingCode: s.trackingCode,
          mode: s.mode,
          excursionCount: s.excursionCount ?? 0,
          custodyEvents: s.custodyEvents ?? [],
          exportDocs: s.exportDocs ?? [],
        })),
      receiptHashes: state.impactLedger.map((e) => ({
        receiptCode: e.receiptCode,
        batchId: e.batchId ?? "N/A",
        hash: e.receiptHash ?? computeReceiptHashSync(`${e.receiptCode}|${e.foodDivertedKg}`),
      })),
      impactLedgerCsv: [csvHeader, ...csvRows].join("\n"),
    };

    downloadTextFile(
      "agridev-pilot-evidence-bundle.json",
      JSON.stringify(bundle, null, 2),
      "application/json;charset=utf-8"
    );
    pushToast(
      "Pilot Evidence Bundle Exported",
      "emerald",
      "Includes CSV ledger, receipt hashes, and custody chain."
    );
  }, [state, pushToast]);

  const registerAccount = useCallback(
    async (
    payload: {
      fullName: string;
      role: UserRole;
      contact: string;
      region: string;
      ghanaPostGps: string;
      password: string;
    }): Promise<{ ok: boolean; message: string }> => {
      const allowedRoles: UserRole[] = ["Farmer", "Buyer", "Driver"];
      const safeRole: UserRole = allowedRoles.includes(payload.role)
        ? payload.role
        : "Farmer";
      const contactNorm = payload.contact.trim().toLowerCase();
      if (!payload.fullName.trim() || !contactNorm || payload.password.length < 4) {
        return {
          ok: false,
          message: "Enter your name, phone/email, and a password (4+ chars).",
        };
      }

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: contactNorm,
          password: payload.password,
          options: { data: { full_name: payload.fullName.trim(), role: safeRole } },
        });
        if (error || !data.user) {
          return { ok: false, message: error?.message || "Could not create the Supabase account." };
        }
        const supabaseUser = data.user;
        const profile = {
          id: supabaseUser.id,
          email: contactNorm,
          full_name: payload.fullName.trim(),
          role: safeRole.toLowerCase(),
        };
        const { error: profileError } = await supabase.from("profiles").upsert(profile);
        if (profileError) {
          return { ok: false, message: "Account created, but the AGRIDEV profile could not be saved." };
        }
        setState((prev) => ({
          ...prev,
          userRole: safeRole,
          currentUser: {
            id: supabaseUser.id,
            fullName: profile.full_name,
            role: safeRole,
            contact: contactNorm,
            region: payload.region.trim() || "Madina Market",
            ghanaPostGps: payload.ghanaPostGps.trim().toUpperCase() || "GM-045-8921",
            createdAt: new Date().toISOString(),
          },
        }));
        setActiveSection("dashboard");
        setAuthModalMode("closed");
        pushToast(`Welcome, ${profile.full_name}!`, "emerald", `Registered as ${safeRole}.`);
        return { ok: true, message: "Registered!" };
      }

      let passwordHash: string;
      try {
        passwordHash = await hashPassword(payload.password);
      } catch {
        return { ok: false, message: "This browser cannot securely create an account." };
      }

      const account: RegisteredAccount & { passwordHash: string } = {
        id: makeId("usr"),
        fullName: payload.fullName.trim(),
        role: safeRole,
        contact: contactNorm,
        region: payload.region.trim() || "Madina Market",
        ghanaPostGps: payload.ghanaPostGps.trim().toUpperCase() || "GM-045-8921",
        createdAt: new Date().toISOString(),
        passwordHash,
      };

      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(ACCOUNTS_KEY);
          const list = raw
            ? (JSON.parse(raw) as (RegisteredAccount & { passwordHash?: string; password?: string })[])
            : [];
          const existing = list.find((a) => a.contact === contactNorm);
          if (existing) {
            return {
              ok: false,
              message:
                "An account already exists for this phone/email. Roles are locked after registration — please sign in instead.",
            };
          }
          window.localStorage.setItem(
            ACCOUNTS_KEY,
            JSON.stringify([account, ...list])
          );
        } catch {
          // ignore storage error
        }
      }

      const publicAccount: RegisteredAccount = {
        id: account.id,
        fullName: account.fullName,
        role: account.role,
        contact: account.contact,
        region: account.region,
        ghanaPostGps: account.ghanaPostGps,
        createdAt: account.createdAt,
      };

      setState((prev) => ({
        ...prev,
        userRole: safeRole,
        currentUser: publicAccount,
      }));
      setActiveSection("dashboard");
      setAuthModalMode("closed");
      pushToast(
        `Welcome, ${account.fullName}!`,
        "emerald",
        `Registered as ${safeRole} (${account.region}).`
      );
      return { ok: true, message: "Registered!" };
    },
    [pushToast]
  );

  const loginAccount = useCallback(
    async (payload: { contact: string; password: string }): Promise<{
      ok: boolean;
      message: string;
    }> => {
      const contactNorm = payload.contact.trim().toLowerCase();
      if (!contactNorm || !payload.password) {
        return { ok: false, message: "Enter your phone/email and password." };
      }

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: contactNorm,
          password: payload.password,
        });
        if (error || !data.user) {
          return { ok: false, message: error?.message || "Invalid credentials." };
        }
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", data.user.id)
          .maybeSingle();
        const roleMap: Record<string, UserRole> = {
          farmer: "Farmer",
          buyer: "Buyer",
          driver: "Driver",
          trader: "Trader",
        };
        const safeRole = roleMap[profile?.role ?? ""] ?? "Farmer";
        setState((prev) => ({
          ...prev,
          userRole: safeRole,
          currentUser: {
            id: data.user.id,
            fullName: profile?.full_name || data.user.email || "AGRIDEV User",
            role: safeRole,
            contact: data.user.email || contactNorm,
            region: "Madina Market",
            ghanaPostGps: "GM-045-8921",
            createdAt: data.user.created_at || new Date().toISOString(),
          },
        }));
        setActiveSection("dashboard");
        setAuthModalMode("closed");
        pushToast("Signed in", "blue", `${safeRole} portal active.`);
        return { ok: true, message: "Signed in!" };
      }

      let found: (RegisteredAccount & { passwordHash?: string; password?: string }) | undefined;
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(ACCOUNTS_KEY);
          const list = raw
            ? (JSON.parse(raw) as (RegisteredAccount & { passwordHash?: string; password?: string })[])
            : [];
          found = list.find((a) => a.contact === contactNorm);
        } catch {
          found = undefined;
        }
      }

      if (!found) {
        return {
          ok: false,
          message: "No matching account found. Try registering or use a Demo Quick Fill.",
        };
      }

      let validPassword = false;
      if (found.passwordHash) {
        validPassword = await verifyPassword(payload.password, found.passwordHash);
      } else if (found.password) {
        // One-time migration for accounts created by the old prototype.
        validPassword = found.password === payload.password;
        if (validPassword && typeof window !== "undefined") {
          try {
            const raw = window.localStorage.getItem(ACCOUNTS_KEY);
            const list = raw
              ? (JSON.parse(raw) as (RegisteredAccount & { passwordHash?: string; password?: string })[])
              : [];
            const migratedHash = await hashPassword(payload.password);
            window.localStorage.setItem(
              ACCOUNTS_KEY,
              JSON.stringify(
                list.map((account) =>
                  account.id === found?.id
                    ? { ...account, passwordHash: migratedHash, password: undefined }
                    : account
                )
              )
            );
          } catch {
            // A successful login remains valid even if browser migration fails.
          }
        }
      }

      if (!validPassword) {
        return { ok: false, message: "No matching account found. Try registering or use a Demo Quick Fill." };
      }

      const allowedRoles: UserRole[] = ["Farmer", "Buyer", "Driver"];
      const safeRole: UserRole = allowedRoles.includes(found.role)
        ? found.role
        : "Farmer";

      setState((prev) => ({
        ...prev,
        userRole: safeRole,
        currentUser: {
          id: found.id,
          fullName: found.fullName,
          role: safeRole,
          contact: found.contact,
          region: found.region,
          ghanaPostGps: found.ghanaPostGps,
          createdAt: found.createdAt,
        },
      }));
      setActiveSection("dashboard");
      setAuthModalMode("closed");
      pushToast(`Signed in as ${found.fullName}`, "blue", `${safeRole} Portal active.`);
      return { ok: true, message: "Signed in!" };
    },
    [pushToast]
  );

  const loginDemoAccount = useCallback(
    (role: UserRole) => {
      const demoProfiles: Record<UserRole, { name: string; region: string; gps: string }> = {
        Farmer: { name: "Ama Mensah", region: "Tamale Central", gps: "NT-015-9902" },
        Buyer: { name: "East Legon Buyer", region: "East Legon", gps: "GM-045-8921" },
        Driver: { name: "Kofi Asante", region: "N6 Corridor", gps: "GM-045-8921" },
        Trader: { name: "Madina Trader", region: "Madina Market", gps: "GM-045-8921" },
      };
      const meta = demoProfiles[role];
      const account: RegisteredAccount = {
        id: DEMO_USER_IDS[role],
        fullName: meta.name,
        role,
        contact: `${role.toLowerCase()}@agridev.demo`,
        region: meta.region,
        ghanaPostGps: meta.gps,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        userRole: role,
        currentUser: account,
      }));
      setActiveSection("dashboard");
      setAuthModalMode("closed");
      pushToast(
        `Signed in as ${meta.name}`,
        "blue",
        `${role} role is locked for this session. Showing only your assigned deliveries.`
      );
    },
    [pushToast]
  );

  const logoutAccount = useCallback(() => {
    void getSupabaseClient()?.auth.signOut();
    setState((prev) => ({ ...prev, currentUser: null }));
    pushToast("Signed out", "blue", "Switched back to guest preview mode.");
  }, [pushToast]);

  useEffect(() => {
    if (!hydrated) return;
    return subscribeCommsSignals((signal) => {
      if (signal.kind !== "chat_message") return;
      const myId = state.currentUser?.id ?? "guest";
      if (signal.senderId === myId) return;
      setState((prev) => {
        if ((prev.blockedUsers ?? []).includes(signal.senderName)) return prev;
        const incoming: MarketplaceMessage = {
          id: makeId("msg"),
          conversationId: signal.conversationId,
          listingId: signal.listingId,
          cropName: signal.cropName,
          senderId: signal.senderId,
          senderName: signal.senderName,
          senderRole: "Farmer",
          recipientName: signal.recipientName,
          text: signal.text,
          imageUrl: signal.imageUrl,
          timestamp: signal.timestamp,
          status: "delivered",
        };
        return {
          ...prev,
          messages: [...(prev.messages ?? []), incoming],
          notifications: [
            {
              id: makeId("ntf"),
              title: `New message from ${signal.senderName}`,
              body: signal.text || "Sent an image",
              severity: "emerald",
              timestamp: "Just now",
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });
    });
  }, [hydrated, state.currentUser?.id]);

  const sendMarketplaceMessage = useCallback(
    (payload: {
      conversationId: string;
      recipientName: string;
      text: string;
      imageUrl?: string;
      listingId?: string;
      cropName?: string;
    }) => {
      const senderId = state.currentUser?.id ?? `usr-${state.userRole.toLowerCase()}`;
      const senderName = state.currentUser?.fullName ?? state.userRole;
      const senderRole = state.currentUser?.role ?? state.userRole;
      const timestamp = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const msg: MarketplaceMessage = {
        id: makeId("msg"),
        conversationId: payload.conversationId,
        listingId: payload.listingId,
        cropName: payload.cropName,
        senderId,
        senderName,
        senderRole,
        recipientName: payload.recipientName,
        text: payload.text,
        imageUrl: payload.imageUrl,
        timestamp,
        status: "delivered",
      };
      setState((prev) => ({
        ...prev,
        messages: [...(prev.messages ?? []), msg],
      }));
      publishCommsSignal({
        kind: "chat_message",
        conversationId: payload.conversationId,
        senderId,
        senderName,
        recipientName: payload.recipientName,
        text: payload.text,
        imageUrl: payload.imageUrl,
        listingId: payload.listingId,
        cropName: payload.cropName,
        timestamp,
      });
    },
    [state.currentUser, state.userRole]
  );

  const markConversationRead = useCallback((conversationId: string) => {
    setState((prev) => ({
      ...prev,
      messages: (prev.messages ?? []).map((m) =>
        m.conversationId === conversationId ? { ...m, status: "read" as const } : m
      ),
    }));
  }, []);

  const submitPurchaseEnquiry = useCallback(
    (payload: {
      listingId: string;
      cropName: string;
      farmerName: string;
      quantityKg: number;
      proposedPriceGhs: number;
      note?: string;
    }) => {
      const buyerId = state.currentUser?.id ?? "usr-demo-buyer";
      const buyerName = state.currentUser?.fullName ?? "Buyer";
      const enquiry: PurchaseEnquiry = {
        id: makeId("enq"),
        listingId: payload.listingId,
        cropName: payload.cropName,
        buyerId,
        buyerName,
        farmerName: payload.farmerName,
        quantityKg: payload.quantityKg,
        proposedPriceGhs: payload.proposedPriceGhs,
        note: payload.note,
        status: "pending",
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      const convId = `conv-${payload.farmerName.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
      const summaryText = `Purchase Enquiry: ${payload.quantityKg} kg of ${payload.cropName} at GH₵${payload.proposedPriceGhs}${payload.note ? ` — "${payload.note}"` : ""}`;
      setState((prev) => ({
        ...prev,
        enquiries: [enquiry, ...(prev.enquiries ?? [])],
        notifications: [
          {
            id: makeId("ntf"),
            title: `Purchase Enquiry Sent to ${payload.farmerName}`,
            body: summaryText,
            severity: "emerald",
            timestamp: "Just now",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      sendMarketplaceMessage({
        conversationId: convId,
        recipientName: payload.farmerName,
        text: summaryText,
        listingId: payload.listingId,
        cropName: payload.cropName,
      });
      pushToast(
        "Purchase Enquiry Sent",
        "emerald",
        `${payload.farmerName} received your enquiry for ${payload.quantityKg} kg.`
      );
    },
    [pushToast, sendMarketplaceMessage, state.currentUser]
  );

  const respondToEnquiry = useCallback(
    (enquiryId: string, decision: "accepted" | "declined") => {
      setState((prev) => {
        const target = (prev.enquiries ?? []).find((e) => e.id === enquiryId);
        if (!target) return prev;
        return {
          ...prev,
          enquiries: (prev.enquiries ?? []).map((e) =>
            e.id === enquiryId ? { ...e, status: decision } : e
          ),
          notifications: [
            {
              id: makeId("ntf"),
              title: `Enquiry ${decision === "accepted" ? "Accepted" : "Declined"}`,
              body: `${target.farmerName} ${decision} enquiry for ${target.quantityKg} kg of ${target.cropName}.`,
              severity: decision === "accepted" ? "emerald" : "amber",
              timestamp: "Just now",
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });
      pushToast(
        `Enquiry ${decision}`,
        decision === "accepted" ? "emerald" : "amber"
      );
    },
    [pushToast]
  );

  const blockUser = useCallback(
    (userName: string, reportReason?: string) => {
      setState((prev) => ({
        ...prev,
        blockedUsers: Array.from(new Set([...(prev.blockedUsers ?? []), userName])),
      }));
      pushToast(
        reportReason ? `Reported & Blocked ${userName}` : `Blocked ${userName}`,
        "amber",
        reportReason ? `Reason logged: ${reportReason}` : "You will no longer receive messages or calls."
      );
    },
    [pushToast]
  );

  const logCallRecord = useCallback(
    (entry: Omit<CallLogEntry, "id" | "timestamp">) => {
      const record: CallLogEntry = {
        ...entry,
        id: makeId("call"),
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setState((prev) => ({
        ...prev,
        callHistory: [record, ...(prev.callHistory ?? [])].slice(0, 20),
        notifications:
          entry.status === "missed"
            ? [
                {
                  id: makeId("ntf"),
                  title: `Missed ${entry.mode} call`,
                  body: `Missed ${entry.mode} call with ${entry.peerName}`,
                  severity: "amber",
                  timestamp: "Just now",
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
      }));
    },
    []
  );

  const markNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetDemoState = useCallback(() => {
    setState(INITIAL_AGRIDEV_STATE);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    pushToast("Demo data reset", "blue", "Restored Earth Prize 2027 baseline.");
  }, [pushToast]);

  const userShipments = useMemo(() => {
    return state.shipments.filter((s) =>
      isUserPartyToShipment(s, state.currentUser)
    );
  }, [state.shipments, state.currentUser]);

  const availableDriverDeliveries = useMemo(
    () => state.shipments.filter((s) => !s.driverId && s.status === "pending"),
    [state.shipments]
  );

  const acceptDelivery = useCallback(
    (shipmentId: string) => {
      const driverId = state.currentUser?.role === "Driver" ? state.currentUser.id : null;
      if (!driverId) {
        pushToast("Driver account required", "amber", "Sign in as a driver to accept deliveries.");
        return;
      }

      const delivery = state.shipments.find(
        (shipment) => shipment.id === shipmentId && !shipment.driverId && shipment.status === "pending"
      );
      if (!delivery) {
        pushToast("Delivery no longer available", "amber", "Choose another delivery from the queue.");
        return;
      }

      setState((prev) => ({
        ...prev,
        shipments: prev.shipments.map((shipment) =>
          shipment.id === shipmentId
            ? { ...shipment, driverId, status: "in_transit" as const }
            : shipment
        ),
        offlineQueue: queueIfOffline(
          prev,
          "CREATE_SHIPMENT",
          `Accepted delivery ${delivery.trackingCode} (${delivery.originName} -> ${delivery.destinationName})`
        ),
      }));
      setSelectedMode(delivery.mode);
      setSelectedShipmentId(delivery.id);
      pushToast(`Delivery ${delivery.trackingCode} accepted`, "emerald", `${delivery.originName} → ${delivery.destinationName}`);
    },
    [pushToast, queueIfOffline, state.currentUser, state.shipments]
  );

  const trackAssignedShipment = useCallback(
    (trackingCode: string): { ok: boolean; message: string } => {
      const cleaned = trackingCode.trim().toUpperCase();
      if (!cleaned) {
        return { ok: false, message: "Enter a tracking code (e.g. #AG-482)." };
      }
      const normalized = cleaned.startsWith("#") ? cleaned : `#${cleaned}`;
      const found = state.shipments.find(
        (s) => s.trackingCode.toUpperCase() === normalized
      );
      if (!found) {
        return { ok: false, message: `Delivery ${normalized} was not found.` };
      }
      if (!isUserPartyToShipment(found, state.currentUser)) {
        return {
          ok: false,
          message: `Access denied: ${normalized} is not assigned to your account.`,
        };
      }
      setSelectedShipmentId(found.id);
      setSelectedMode(found.mode);
      pushToast(`Tracking ${found.trackingCode}`, "emerald", `${found.originName} → ${found.destinationName}`);
      return {
        ok: true,
        message: `Now tracking ${found.trackingCode} (${found.originName} → ${found.destinationName}).`,
      };
    },
    [pushToast, state.currentUser, state.shipments]
  );

  const activeShipment = useMemo<Shipment | null>(() => {
    if (userShipments.length === 0) return null;
    if (selectedShipmentId) {
      const byId = userShipments.find((s) => s.id === selectedShipmentId);
      if (byId) return byId;
    }
    return (
      userShipments.find((s) => s.mode === selectedMode) || userShipments[0]
    );
  }, [userShipments, selectedMode, selectedShipmentId]);

  const kpis = useMemo(() => {
    const activeListings = state.listings.filter(
      (l) => l.status !== "rescued" && l.status !== "diverted" && l.status !== "sold"
    );
    const activeListingsCount =
      state.baseStats.baseActiveListingsOffset + activeListings.length;

    const ledgerFoodKg = state.impactLedger.reduce((s, e) => s + e.foodDivertedKg, 0);
    const ledgerCo2eKg = state.impactLedger.reduce((s, e) => s + e.co2ePreventedKg, 0);
    const totalWaterSavedLiters = state.impactLedger.reduce(
      (s, e) => s + e.waterSavedLiters,
      0
    );
    const totalRevenueProtectedGhs = state.impactLedger.reduce(
      (s, e) => s + e.revenueProtectedGhs,
      0
    );

    const rescueLive = activeListings.filter(
      (l) => computePerishability(l, state.clockOffsetHours).isRescueTier
    ).length;

    return {
      activeListingsCount,
      wasteDivertedTons: Number(
        (state.baseStats.baseWasteDivertedTonsOffset + ledgerFoodKg / 1000).toFixed(1)
      ),
      rescueTierCount: state.baseStats.baseRescueTierOffset + rescueLive,
      ghgPreventedTons: Number(
        (state.baseStats.baseGhgPreventedTonsOffset + ledgerCo2eKg / 1000).toFixed(1)
      ),
      totalWaterSavedLiters,
      totalRevenueProtectedGhs,
      creditBalance: state.creditEntries
        .filter((c) => c.status !== "pending")
        .reduce((s, c) => s + c.points, 0),
      pendingCredits: state.creditEntries
        .filter((c) => c.status === "pending")
        .reduce((s, c) => s + c.points, 0),
      unreadNotifications: state.notifications.filter((n) => !n.read).length,
    };
  }, [state]);

  const primaryRescueListing = useMemo(() => {
    return (
      state.listings.find(
        (l) =>
          l.status !== "rescued" &&
          l.status !== "diverted" &&
          computePerishability(l, state.clockOffsetHours).isRescueTier &&
          l.cropKey === "tomatoes"
      ) ||
      state.listings.find(
        (l) =>
          l.status !== "rescued" &&
          l.status !== "diverted" &&
          computePerishability(l, state.clockOffsetHours).isRescueTier
      ) ||
      state.listings[0] ||
      null
    );
  }, [state.listings, state.clockOffsetHours]);

  const value = useMemo<AgriDevContextValue>(
    () => ({
      state,
      activeSection,
      setActiveSection: setSafeActiveSection,
      selectedMode,
      setSelectedMode,
      selectedShipmentId,
      setSelectedShipmentId,
      trackAssignedShipment,
      userShipments,
      availableDriverDeliveries,
      activeShipment,
      acceptDelivery,
      toggleOfflineMode,
      queueStandbyLocation,
      advanceClock,
      advanceShipment,
      midRouteDivertShipment,
      buyRescueDeal,
      acceptFlashBid,
      splitHarvestBatch,
      recordCustodyHandoff,
      toggleExportDoc,
      verifyDoorstepOtp,
      divertToCircular,
      verifyPendingCredit,
      redeemCircularCredits,
      retryOfflineAction,
      resolveOfflineConflict,
      runSandboxScenario,
      exportPilotEvidenceBundle,
      methodologyOpen,
      setMethodologyOpen,
      offlineDrawerOpen,
      setOfflineDrawerOpen,
      mobileMenuOpen,
      setMobileMenuOpen,
      authModalMode,
      setAuthModalMode,
      registerAccount,
      loginAccount,
      loginDemoAccount,
      logoutAccount,
      sendMarketplaceMessage,
      markConversationRead,
      submitPurchaseEnquiry,
      respondToEnquiry,
      blockUser,
      logCallRecord,
      joinPool,
      createPool,
      reserveBackhaul,
      addListing,
      toggleExportSplit,
      submitUssdCheckIn,
      createShipment,
      markNotificationsRead,
      resetDemoState,
      hydrated,
      supabaseReady: isSupabaseConfigured,
      kpis,
      primaryRescueListing,
      toast,
      dismissToast: () => setToast(null),
    }),
    [
      state,
      activeSection,
      setSafeActiveSection,
      selectedMode,
      selectedShipmentId,
      trackAssignedShipment,
      userShipments,
      availableDriverDeliveries,
      activeShipment,
      acceptDelivery,
      toggleOfflineMode,
      queueStandbyLocation,
      advanceClock,
      advanceShipment,
      midRouteDivertShipment,
      buyRescueDeal,
      acceptFlashBid,
      splitHarvestBatch,
      recordCustodyHandoff,
      toggleExportDoc,
      verifyDoorstepOtp,
      divertToCircular,
      verifyPendingCredit,
      redeemCircularCredits,
      retryOfflineAction,
      resolveOfflineConflict,
      runSandboxScenario,
      exportPilotEvidenceBundle,
      methodologyOpen,
      offlineDrawerOpen,
      mobileMenuOpen,
      authModalMode,
      registerAccount,
      loginAccount,
      loginDemoAccount,
      logoutAccount,
      sendMarketplaceMessage,
      markConversationRead,
      submitPurchaseEnquiry,
      respondToEnquiry,
      blockUser,
      logCallRecord,
      joinPool,
      createPool,
      reserveBackhaul,
      addListing,
      toggleExportSplit,
      submitUssdCheckIn,
      createShipment,
      markNotificationsRead,
      resetDemoState,
      hydrated,
      kpis,
      primaryRescueListing,
      toast,
    ]
  );

  return <AgriDevContext.Provider value={value}>{children}</AgriDevContext.Provider>;
}

export function useAgriDev() {
  const ctx = useContext(AgriDevContext);
  if (!ctx) throw new Error("useAgriDev must be used inside AgriDevProvider");
  return ctx;
}
