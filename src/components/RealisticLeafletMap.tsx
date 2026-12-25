"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Truck,
  Tractor,
  ShoppingBag,
  Layers,
  Navigation,
  Phone,
  Volume2,
  X,
  Crosshair,
  Plus,
  Minus,
  Play,
  Pause,
  FastForward,
  ShieldAlert,
  Radio,
  Route,
  Flame,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import {
  INITIAL_LIVE_ACTORS,
  ROUTE_MAP,
  samplePolyline,
  type LiveMapActor,
  type MapActorKind,
} from "@/lib/liveActors";
import { speakText } from "@/lib/fao";
import { isActorVisibleToUser } from "@/lib/ownership";
import type { Shipment, TransportMode } from "@/types/agridev";

type BaseMapStyle = "streets" | "satellite" | "light";

const CARTO_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();
const CARTO_VOYAGER_URL =
  process.env.NEXT_PUBLIC_CARTO_RASTER_TILE_URL?.trim() ||
  `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png${CARTO_KEY ? `?key=${encodeURIComponent(CARTO_KEY)}` : ""}`;
const CARTO_LIGHT_URL = `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png${CARTO_KEY ? `?key=${encodeURIComponent(CARTO_KEY)}` : ""}`;

const TILE_URLS: Record<
  BaseMapStyle,
  { url: string; attribution: string; label: string }
> = {
  streets: {
    url: CARTO_VOYAGER_URL,
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    label: "Streets",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri World Imagery",
    label: "Satellite",
  },
  light: {
    url: CARTO_LIGHT_URL,
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    label: "Light",
  },
};

const ICON_SVG = {
  truck: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>`,
  ship: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/></svg>`,
  plane: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`,
  farmer: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
  consumer: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
};

function createActorIcon(actor: LiveMapActor, selected: boolean) {
  const isDriver = actor.kind === "driver";
  const isFarmer = actor.kind === "farmer";
  const bg = isDriver
    ? "#1D56D8"
    : isFarmer
      ? actor.status === "urgent"
        ? "#DC2626"
        : "#059669"
      : "#D97706";

  const pulseColor = isDriver
    ? "rgba(29,86,216,0.42)"
    : isFarmer && actor.status === "urgent"
      ? "rgba(220,38,38,0.45)"
      : "rgba(5,150,105,0.28)";

  const innerSvg = isDriver
    ? actor.id === "drv-sea"
      ? ICON_SVG.ship
      : actor.id === "drv-air"
        ? ICON_SVG.plane
        : ICON_SVG.truck
    : isFarmer
      ? ICON_SVG.farmer
      : ICON_SVG.consumer;

  const badgeText = isDriver
    ? `${actor.speedKmh ?? 0} km/h`
    : actor.kind === "farmer"
      ? actor.status === "urgent"
        ? "Rescue"
        : "Farm"
      : "Buyer";

  const size = selected ? 36 : 30;
  const html = `
    <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;">
      ${
        isDriver || actor.status === "urgent"
          ? `<span class="agridev-pulse-ring" style="background:${pulseColor};top:${size / 2}px;"></span>`
          : ""
      }
      <div style="
        position:relative;
        width:${size}px;height:${size}px;border-radius:9999px;
        background:${bg};
        border:${selected ? "3px solid #FFFFFF" : "2.5px solid #FFFFFF"};
        box-shadow:0 4px 14px rgba(15,23,42,0.34);
        display:flex;align-items:center;justify-content:center;
      ">${innerSvg}</div>
      <span style="
        margin-top:2px;
        padding:1px 6px;
        border-radius:9999px;
        background:rgba(255,255,255,0.95);
        border:1px solid ${selected ? bg : "#CBD5E1"};
        color:#0F172A;
        font-size:9px;
        font-weight:800;
        white-space:nowrap;
        box-shadow:0 2px 6px rgba(15,23,42,0.16);
      ">${actor.name.split(" ")[0]} · ${badgeText}</span>
    </div>
  `;

  return L.divIcon({
    className: "agridev-leaflet-pin",
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function RealisticLeafletMap({
  compact = false,
  shipment,
  mode,
}: {
  compact?: boolean;
  shipment: Shipment;
  mode: TransportMode;
}) {
  const {
    state,
    userShipments,
    mobileMenuOpen,
    advanceShipment,
    midRouteDivertShipment,
    submitUssdCheckIn,
  } = useAgriDev();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const layerGroupsRef = useRef<{
    routes: L.LayerGroup;
    heat: L.LayerGroup;
    actors: L.LayerGroup;
  } | null>(null);
  const actorMarkersRef = useRef<Map<string, L.Marker>>(new Map());

  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>("streets");
  const [showDrivers, setShowDrivers] = useState(true);
  const [showFarmers, setShowFarmers] = useState(true);
  const [showConsumers, setShowConsumers] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showHeat, setShowHeat] = useState(true);
  const [liveTracking, setLiveTracking] = useState(true);
  const [selectedActorId, setSelectedActorId] = useState<string>("drv-482");
  const [progressMap, setProgressMap] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    INITIAL_LIVE_ACTORS.forEach((a) => {
      if (a.routeKey) init[a.id] = a.initialProgress ?? 0.3;
    });
    return init;
  });

  // Strictly filter actors to parties belonging to the logged-in user's own deliveries
  const scopedBaseActors = useMemo(
    () => INITIAL_LIVE_ACTORS.filter((a) => isActorVisibleToUser(a, state.currentUser)),
    [state.currentUser]
  );

  // Derive live positions ONLY for the current user's authorized actors
  const actors = useMemo<LiveMapActor[]>(() => {
    return scopedBaseActors.map((a) => {
      if (!a.routeKey) return a;
      const coords = ROUTE_MAP[a.routeKey];
      const prog = progressMap[a.id] ?? a.initialProgress ?? 0.5;
      const pt = samplePolyline(coords, prog);
      return { ...a, lat: pt.lat, lon: pt.lon, headingDeg: pt.headingDeg };
    });
  }, [scopedBaseActors, progressMap]);

  const ownedModes = useMemo(
    () => new Set(userShipments.map((s) => s.mode)),
    [userShipments]
  );

  const selectedActor = useMemo(
    () => actors.find((a) => a.id === selectedActorId) ?? null,
    [actors, selectedActorId]
  );

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [6.85, -1.05],
      zoom: 7,
      zoomControl: false,
      attributionControl: true,
    });

    const tile = L.tileLayer(TILE_URLS.streets.url, {
      attribution: TILE_URLS.streets.attribution,
      maxZoom: 19,
    }).addTo(map);

    const routes = L.layerGroup().addTo(map);
    const heat = L.layerGroup().addTo(map);
    const actorsLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileRef.current = tile;
    layerGroupsRef.current = { routes, heat, actors: actorsLayer };
    const actorMarkers = actorMarkersRef.current;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layerGroupsRef.current = null;
      actorMarkers.clear();
    };
  }, []);

  // Switch Base Map Tiles (Streets / Satellite / Light)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
    }
    tileRef.current = L.tileLayer(TILE_URLS[baseStyle].url, {
      attribution: TILE_URLS[baseStyle].attribution,
      maxZoom: 19,
    }).addTo(map);
    tileRef.current.bringToBack();
  }, [baseStyle]);

  // Smoothly fly camera when shipment transport mode changes (only within owned routes)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mode === "Road" && ownedModes.has("Road")) {
      map.flyTo([7.05, -1.05], 7, { duration: 1.0 });
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedActorId(scopedBaseActors.find((a) => a.id === "drv-482")?.id ?? scopedBaseActors[0]?.id ?? "");
    } else if (mode === "Sea" && ownedModes.has("Sea")) {
      map.flyTo([28.5, -10.5], 3, { duration: 1.0 });
      setSelectedActorId(scopedBaseActors.find((a) => a.id === "drv-sea")?.id ?? scopedBaseActors[0]?.id ?? "");
    } else if (mode === "Air" && ownedModes.has("Air")) {
      map.flyTo([28.5, 0.5], 3, { duration: 1.0 });
      setSelectedActorId(scopedBaseActors.find((a) => a.id === "drv-air")?.id ?? scopedBaseActors[0]?.id ?? "");
    } else {
      setSelectedActorId(scopedBaseActors[0]?.id ?? "");
    }
  }, [mode, ownedModes, scopedBaseActors]);

  // Live animated movement ticker ONLY for the current user's authorized drivers
  useEffect(() => {
    if (!liveTracking) return;
    const id = window.setInterval(() => {
      setProgressMap((prev) => {
        const next = { ...prev };
        scopedBaseActors.forEach((a) => {
          if (!a.routeKey || !a.speedFactor) return;
          const cur = prev[a.id] ?? a.initialProgress ?? 0;
          const bumped = cur + a.speedFactor;
          next[a.id] = bumped > 0.98 ? 0.08 : bumped;
        });
        return next;
      });
    }, 1200);
    return () => window.clearInterval(id);
  }, [liveTracking, scopedBaseActors]);

  // Draw ONLY routes belonging to the current user's own assigned deliveries
  useEffect(() => {
    const groups = layerGroupsRef.current;
    if (!groups) return;
    groups.routes.clearLayers();
    if (!showRoutes) return;

    if (ownedModes.has("Road")) {
      const activeRoad = ROUTE_MAP.tamale_accra;
      const truckProg = progressMap["drv-482"] ?? 0.49;
      const splitIdx = Math.max(1, Math.floor(truckProg * (activeRoad.length - 1)));
      const truckPt = samplePolyline(activeRoad, truckProg);

      L.polyline(
        [...activeRoad.slice(0, splitIdx + 1), [truckPt.lat, truckPt.lon]],
        { color: "#1D56D8", weight: 5, opacity: 0.95, lineCap: "round" }
      ).addTo(groups.routes);

      L.polyline(
        [[truckPt.lat, truckPt.lon], ...activeRoad.slice(splitIdx + 1)],
        {
          color: "#2563EB",
          weight: 4,
          opacity: 0.72,
          dashArray: "9 9",
          lineCap: "round",
        }
      ).addTo(groups.routes);

      L.polyline(ROUTE_MAP.madina_legon, {
        color: "#059669",
        weight: 4.5,
        opacity: 0.9,
        lineCap: "round",
      }).addTo(groups.routes);
    }

    if (ownedModes.has("Sea")) {
      L.polyline(ROUTE_MAP.tema_rotterdam, {
        color: "#0284C7",
        weight: 3,
        opacity: 0.75,
        dashArray: "7 8",
      }).addTo(groups.routes);
    }

    if (ownedModes.has("Air")) {
      L.polyline(ROUTE_MAP.acc_london, {
        color: "#6366F1",
        weight: 2.5,
        opacity: 0.72,
        dashArray: "4 8",
      }).addTo(groups.routes);
    }
  }, [showRoutes, progressMap, ownedModes]);

  // Draw Market Glut Heat Circles
  useEffect(() => {
    const groups = layerGroupsRef.current;
    if (!groups) return;
    groups.heat.clearLayers();
    if (!showHeat) return;

    state.markets.forEach((m) => {
      const color =
        m.glutLevel === "High"
          ? "#DC2626"
          : m.glutLevel === "Medium"
            ? "#D97706"
            : "#059669";
      L.circle([m.lat, m.lon], {
        radius: m.glutLevel === "High" ? 18000 : m.glutLevel === "Medium" ? 12000 : 8000,
        color,
        weight: 1.5,
        fillColor: color,
        fillOpacity: 0.16,
      })
        .bindTooltip(
          `<strong>${m.name}</strong><br/>${m.glutLevel} Glut · ${m.cratesAvailable} crates (${m.rescueTierRatioPct}% Rescue)`,
          { direction: "top" }
        )
        .addTo(groups.heat);
    });
  }, [showHeat, state.markets]);

  // Render & Smoothly Update Drivers / Farmers / Consumers Pins
  useEffect(() => {
    const groups = layerGroupsRef.current;
    if (!groups) return;

    const visibleActors = actors.filter((a) => {
      if (a.kind === "driver") return showDrivers;
      if (a.kind === "farmer") return showFarmers;
      return showConsumers;
    });
    const visibleIds = new Set(visibleActors.map((a) => a.id));

    // Remove hidden markers
    actorMarkersRef.current.forEach((marker, id) => {
      if (!visibleIds.has(id)) {
        groups.actors.removeLayer(marker);
        actorMarkersRef.current.delete(id);
      }
    });

    // Add or update visible markers
    visibleActors.forEach((actor) => {
      const existing = actorMarkersRef.current.get(actor.id);
      const isSelected = actor.id === selectedActorId;
      const icon = createActorIcon(actor, isSelected);
      if (existing) {
        existing.setLatLng([actor.lat, actor.lon]);
        existing.setIcon(icon);
        existing.setZIndexOffset(isSelected ? 1000 : actor.kind === "driver" ? 500 : 200);
      } else {
        const marker = L.marker([actor.lat, actor.lon], {
          icon,
          zIndexOffset: isSelected ? 1000 : actor.kind === "driver" ? 500 : 200,
        });
        marker.on("click", () => {
          setSelectedActorId(actor.id);
          mapRef.current?.panTo([actor.lat, actor.lon], { animate: true });
        });
        marker.addTo(groups.actors);
        actorMarkersRef.current.set(actor.id, marker);
      }
    });
  }, [actors, showDrivers, showFarmers, showConsumers, selectedActorId]);

  const jumpTo = (lat: number, lon: number, zoom: number, focusActorId?: string) => {
    mapRef.current?.flyTo([lat, lon], zoom, { duration: 0.9 });
    if (focusActorId) setSelectedActorId(focusActorId);
  };

  const countByKind = (k: MapActorKind) =>
    scopedBaseActors.filter((a) => a.kind === k).length;

  const renderActorCard = (isFloating: boolean) =>
    selectedActor ? (
      <div
        className={
          isFloating
            ? "pointer-events-auto hidden max-w-[300px] rounded-2xl border border-slate-200 bg-white/96 p-3 shadow-xl backdrop-blur-xs md:block md:w-[295px]"
            : "border-t border-slate-200 bg-white p-3.5 md:hidden"
        }
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white ${
                  selectedActor.kind === "driver"
                    ? "bg-[#1D56D8]"
                    : selectedActor.kind === "farmer"
                      ? "bg-emerald-600"
                      : "bg-amber-500"
                }`}
              >
                {selectedActor.kind}
              </span>
              <span className="truncate text-[10px] font-semibold text-slate-500">
                {selectedActor.statusLabel}
              </span>
            </div>
            <h4 className="mt-1 truncate text-xs font-extrabold text-[#0F1E36]">
              {selectedActor.name}
            </h4>
            <p className="truncate text-[10px] font-medium text-slate-500">
              {selectedActor.vehicleOrOrg}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedActorId("")}
            className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
            aria-label="Close actor card"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-700">
          <p className="flex items-center gap-1 font-bold text-slate-900">
            <Navigation className="h-3 w-3 shrink-0 text-[#1D56D8]" />
            <span className="truncate">{selectedActor.locationLabel}</span>
          </p>
          <p className="mt-0.5 text-slate-600">{selectedActor.cargoSummary}</p>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px]">
          <div className="min-w-0 rounded-lg border border-slate-100 bg-white py-1">
            <span className="block text-[9px] text-slate-400">
              {selectedActor.kind === "driver" ? "Speed" : "GPS Pin"}
            </span>
            <span className="block truncate font-mono font-extrabold text-slate-900">
              {selectedActor.kind === "driver"
                ? `${selectedActor.speedKmh ?? 0} km/h`
                : selectedActor.ghanaPostGps || "—"}
            </span>
          </div>
          <div className="min-w-0 rounded-lg border border-slate-100 bg-white py-1">
            <span className="block text-[9px] text-slate-400">ETA</span>
            <span className="block truncate font-extrabold text-[#1D56D8]">
              {selectedActor.etaText || "Live"}
            </span>
          </div>
          <div className="min-w-0 rounded-lg border border-slate-100 bg-white py-1">
            <span className="block text-[9px] text-slate-400">Shelf</span>
            <span className="block truncate font-extrabold text-emerald-700">
              {selectedActor.shelfLifeHours
                ? `${selectedActor.shelfLifeHours}h`
                : "Fresh"}
            </span>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              speakText(
                `${selectedActor.kind} ${selectedActor.name}, ${selectedActor.statusLabel}. ` +
                  `${selectedActor.cargoSummary}. Location: ${selectedActor.locationLabel}.`
              )
            }
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 md:min-h-[30px] md:px-2 md:text-[10px]"
            title="Voice readout"
          >
            <Volume2 className="h-3.5 w-3.5" /> Read
          </button>
          {selectedActor.ussdCode && (
            <button
              type="button"
              onClick={() => submitUssdCheckIn(selectedActor.ussdCode!)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1D56D8] hover:bg-blue-100 md:min-h-[30px] md:px-2 md:text-[10px]"
            >
              <Radio className="h-3.5 w-3.5" /> Ping USSD
            </button>
          )}
          <a
            href={`tel:${selectedActor.phone}`}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 md:min-h-[30px] md:px-2 md:text-[10px]"
          >
            <Phone className="h-3.5 w-3.5" /> Call
          </a>
          <button
            type="button"
            onClick={() => midRouteDivertShipment(shipment.id)}
            className="ml-auto inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-600 md:min-h-[30px] md:px-2 md:text-[10px]"
          >
            <ShieldAlert className="h-3.5 w-3.5" /> Divert
          </button>
        </div>
      </div>
    ) : null;

  return (
    <div className="w-full bg-slate-200">
      {/* Real Leaflet Map Viewport — isolated stacking context keeps panes below drawer & floating UI */}
      <div
        className={`relative w-full overflow-hidden bg-slate-200 ${
          compact ? "h-[360px] sm:h-[390px]" : "h-[410px] sm:h-[460px]"
        }`}
      >
        <div className="relative z-0 isolate h-full w-full">
          <div ref={containerRef} className="h-full w-full" />
        </div>

        {/* Hide ALL floating map controls while mobile navigation drawer is open */}
        {!mobileMenuOpen && (
          <>
            {/* Top Overlay Stack: responsive wrap/horizontal-scroll inside safe-area insets */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 p-2.5 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:flex-row sm:items-start sm:justify-between sm:p-3">
              {/* Filter Pills (Drivers / Farmers / Consumers / Routes / Glut) */}
              <div className="no-scrollbar pointer-events-auto flex max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:max-w-[60%] sm:flex-wrap sm:overflow-visible sm:pb-0">
                <button
                  type="button"
                  onClick={() => setShowDrivers((v) => !v)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-sm transition-all md:min-h-[32px] md:px-2.5 md:py-1 md:text-[10px] ${
                    showDrivers
                      ? "border-[#1D56D8] bg-[#1D56D8] text-white"
                      : "border-slate-200 bg-white/95 text-slate-600"
                  }`}
                >
                  <Truck className="h-3.5 w-3.5 md:h-3 md:w-3" />
                  Drivers ({countByKind("driver")})
                </button>
                <button
                  type="button"
                  onClick={() => setShowFarmers((v) => !v)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-sm transition-all md:min-h-[32px] md:px-2.5 md:py-1 md:text-[10px] ${
                    showFarmers
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white/95 text-slate-600"
                  }`}
                >
                  <Tractor className="h-3.5 w-3.5 md:h-3 md:w-3" />
                  Farmers ({countByKind("farmer")})
                </button>
                <button
                  type="button"
                  onClick={() => setShowConsumers((v) => !v)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-sm transition-all md:min-h-[32px] md:px-2.5 md:py-1 md:text-[10px] ${
                    showConsumers
                      ? "border-amber-500 bg-amber-500 text-white"
                      : "border-slate-200 bg-white/95 text-slate-600"
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5 md:h-3 md:w-3" />
                  Consumers ({countByKind("consumer")})
                </button>
                <button
                  type="button"
                  onClick={() => setShowRoutes((v) => !v)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-sm md:min-h-[32px] md:px-2.5 md:py-1 md:text-[10px] ${
                    showRoutes
                      ? "border-slate-800 bg-slate-800 text-white"
                      : "border-slate-200 bg-white/95 text-slate-600"
                  }`}
                >
                  <Route className="h-3.5 w-3.5 md:h-3 md:w-3" />
                  Routes
                </button>
                <button
                  type="button"
                  onClick={() => setShowHeat((v) => !v)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-sm md:min-h-[32px] md:px-2.5 md:py-1 md:text-[10px] ${
                    showHeat
                      ? "border-rose-600 bg-rose-600 text-white"
                      : "border-slate-200 bg-white/95 text-slate-600"
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 md:h-3 md:w-3" />
                  Glut
                </button>
              </div>

              {/* Base Map Layer Switcher + Quick Zoom Presets */}
              <div className="pointer-events-auto flex max-w-full flex-col items-start gap-1.5 sm:items-end">
                <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-xs">
                  <Layers className="ml-1 h-3.5 w-3.5 shrink-0 text-slate-500" />
                  {(["streets", "satellite", "light"] as BaseMapStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setBaseStyle(style)}
                      className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors md:min-h-[28px] md:px-2 md:py-0.5 md:text-[10px] ${
                        baseStyle === style
                          ? "bg-[#0F1E36] text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {TILE_URLS[style].label}
                    </button>
                  ))}
                </div>

                {/* Camera Presets (only for routes the user is a party to) */}
                <div className="hidden flex-wrap justify-end gap-1 sm:flex">
                  {ownedModes.has("Road") && (
                    <>
                      <button
                        type="button"
                        onClick={() => jumpTo(7.1, -1.1, 7, "drv-482")}
                        className="rounded-lg border border-slate-200 bg-white/95 px-2 py-1 text-[10px] font-bold text-slate-700 shadow-xs hover:bg-blue-50 hover:text-[#1D56D8]"
                      >
                        Ghana Corridor
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpTo(5.653, -0.167, 14, "drv-aboboyaa")}
                        className="rounded-lg border border-emerald-300 bg-emerald-50/95 px-2 py-1 text-[10px] font-bold text-emerald-800 shadow-xs hover:bg-emerald-100"
                      >
                        Street: Madina→Legon
                      </button>
                    </>
                  )}
                  {ownedModes.has("Sea") && (
                    <button
                      type="button"
                      onClick={() => jumpTo(28.5, -10.5, 3, "drv-sea")}
                      className="rounded-lg border border-slate-200 bg-white/95 px-2 py-1 text-[10px] font-bold text-slate-700 shadow-xs hover:bg-blue-50 hover:text-[#1D56D8]"
                    >
                      Sea
                    </button>
                  )}
                  {ownedModes.has("Air") && (
                    <button
                      type="button"
                      onClick={() => jumpTo(28.5, 0.5, 3, "drv-air")}
                      className="rounded-lg border border-slate-200 bg-white/95 px-2 py-1 text-[10px] font-bold text-slate-700 shadow-xs hover:bg-blue-50 hover:text-[#1D56D8]"
                    >
                      Air
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Overlay Row: Actor card (desktop float) + Zoom/Live Controls */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-end gap-2 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:p-3 md:justify-between">
              {/* Desktop Floating Selected Actor Card */}
              <div className="hidden md:block">{renderActorCard(true)}</div>

              {/* Zoom + Live Controls (44x44 touch targets on mobile) */}
              <div className="pointer-events-auto flex flex-col items-end gap-1.5">
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => mapRef.current?.zoomIn()}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-slate-50 md:h-9 md:w-9 md:rounded-lg"
                    aria-label="Zoom in"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => mapRef.current?.zoomOut()}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-slate-50 md:h-9 md:w-9 md:rounded-lg"
                    aria-label="Zoom out"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      selectedActor
                        ? jumpTo(selectedActor.lat, selectedActor.lon, 11)
                        : jumpTo(7.1, -1.1, 7)
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-slate-50 md:h-9 md:w-9 md:rounded-lg"
                    aria-label="Center on selected marker"
                  >
                    <Crosshair className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => advanceShipment(shipment.id, 2)}
                    className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] font-bold text-slate-800 shadow-sm hover:bg-slate-50 md:min-h-[32px] md:rounded-lg md:px-2.5 md:py-1 md:text-[10px]"
                    title="Advance shipment +2h"
                  >
                    <FastForward className="h-3.5 w-3.5 text-[#1D56D8]" /> +2h
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveTracking((v) => !v)}
                    className={`inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-xl border px-3 py-1.5 text-[11px] font-bold shadow-sm md:min-h-[32px] md:rounded-lg md:px-2.5 md:py-1 md:text-[10px] ${
                      liveTracking
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white/95 text-slate-800"
                    }`}
                  >
                    {liveTracking ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    {liveTracking ? "Live" : "Paused"}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Mobile Selected Actor Card docked cleanly below the map (zero overlap) */}
      {renderActorCard(false)}
    </div>
  );
}
