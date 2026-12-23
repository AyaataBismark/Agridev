"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, MapPin, Radio, Save, ShieldCheck, WifiOff } from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import type { UserRole } from "@/types/agridev";

type LocationStatus = "idle" | "granted" | "denied" | "unavailable" | "timeout";
type LocationSource = "gps" | "saved" | "fallback" | "manual";
type SelfLocation = {
  lat: number;
  lon: number;
  accuracy: number;
  heading: number | null;
  source: LocationSource;
};

const FALLBACK: Record<"Buyer" | "Driver", SelfLocation> = {
  Buyer: { lat: 5.6037, lon: -0.187, accuracy: 900, heading: null, source: "fallback" },
  Driver: { lat: 5.6037, lon: -0.187, accuracy: 900, heading: null, source: "fallback" },
};

const TILE_URL =
  process.env.NEXT_PUBLIC_CARTO_RASTER_TILE_URL ??
  "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = "&copy; CARTO &copy; OpenStreetMap contributors";

function parseSavedCoordinate(value: string | undefined, fallback: SelfLocation): SelfLocation {
  const match = value?.match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return fallback;
  const lat = Number(match[1]);
  const lon = Number(match[2]);
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return fallback;
  return { ...fallback, lat, lon, accuracy: 700, source: "saved" };
}

function selfIcon(heading: number | null, driver: boolean) {
  const rotation = heading == null ? 0 : heading;
  return L.divIcon({
    className: "agridev-self-location-pin",
    html: `<div style="transform:translate(-50%,-50%);width:40px;height:40px;border-radius:9999px;background:#2563EB;border:3px solid white;box-shadow:0 3px 12px rgba(15,23,42,.38);display:flex;align-items:center;justify-content:center;color:white;font-size:18px;position:relative"><span style="display:block;transform:rotate(${rotation}deg)">${driver ? "➤" : "●"}</span><span style="position:absolute;top:42px;white-space:nowrap;padding:2px 6px;border-radius:9999px;background:white;border:1px solid #93C5FD;color:#1D56D8;font-size:10px;font-weight:800;box-shadow:0 2px 6px rgba(15,23,42,.18)">${driver ? "Your Location" : "Your Location"}</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function StandbySelfLocationMap({ compact = false }: { compact?: boolean }) {
  const { state, queueStandbyLocation } = useAgriDev();
  const role = (state.currentUser?.role ?? state.userRole) as UserRole;
  const isSupportedRole = role === "Buyer" || role === "Driver";
  const driver = role === "Driver";
  const userId = state.currentUser?.id ?? `preview-${role}`;
  const fallback = useMemo(
    () => (isSupportedRole ? parseSavedCoordinate(state.currentUser?.ghanaPostGps, FALLBACK[role]) : FALLBACK.Buyer),
    [isSupportedRole, role, state.currentUser?.ghanaPostGps]
  );
  const savedKey = `agridev_self_pin_v1_${userId}`;
  const availabilityKey = `agridev_driver_availability_v1_${userId}`;
  const telemetryKey = `agridev_standby_telemetry_v1_${userId}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const accuracyRef = useRef<L.Circle | null>(null);
  const lastQueuedAtRef = useRef(0);
  const manualPinModeRef = useRef(false);
  const [location, setLocation] = useState<SelfLocation>(() => {
    if (typeof window !== "undefined") {
      try {
        const rawPin = window.localStorage.getItem(savedKey);
        if (rawPin) return JSON.parse(rawPin) as SelfLocation;
      } catch {
        // Ignore corrupt private pin data and use the fallback.
      }
    }
    return fallback;
  });
  const [status, setStatus] = useState<LocationStatus>("idle");
  const [manualPinMode, setManualPinMode] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    manualPinModeRef.current = manualPinMode;
  }, [manualPinMode]);

  const [savedPin, setSavedPin] = useState<SelfLocation | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const rawPin = window.localStorage.getItem(savedKey);
      return rawPin ? (JSON.parse(rawPin) as SelfLocation) : null;
    } catch {
      return null;
    }
  });
  const [driverOnline, setDriverOnline] = useState(() => {
    if (typeof window === "undefined" || !driver) return true;
    return window.localStorage.getItem(availabilityKey) !== "offline";
  });
  const [telemetryOptIn, setTelemetryOptIn] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(telemetryKey) === "true";
  });

  useEffect(() => {
    const onVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [fallback.lat, fallback.lon],
      zoom: 13,
      zoomControl: false,
      attributionControl: true,
    });
    L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    mapRef.current = map;
    map.on("click", (event: L.LeafletMouseEvent) => {
      if (!manualPinModeRef.current) return;
      setLocation({ lat: event.latlng.lat, lon: event.latlng.lng, accuracy: 35, heading: null, source: "manual" });
      setStatus("unavailable");
      setManualPinMode(false);
    });
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [fallback.lat, fallback.lon, manualPinMode]);

  const applyPosition = useCallback(
    (position: GeolocationPosition) => {
      const next: SelfLocation = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
        accuracy: Math.max(5, position.coords.accuracy || 50),
        heading: Number.isFinite(position.coords.heading) ? position.coords.heading : null,
        source: "gps",
      };
      setLocation(next);
      setStatus("granted");
      if (telemetryOptIn && state.isOfflineMode && Date.now() - lastQueuedAtRef.current > 30_000) {
        lastQueuedAtRef.current = Date.now();
        queueStandbyLocation(next);
      }
    },
    [queueStandbyLocation, state.isOfflineMode, telemetryOptIn]
  );

  const handleGeoError = useCallback((error: GeolocationPositionError) => {
    setStatus(error.code === 1 ? "denied" : error.code === 3 ? "timeout" : "unavailable");
    setLocation((current) => (current.source === "gps" ? fallback : current));
  }, [fallback]);

  const requestLocation = useCallback(() => {
    if (!isSupportedRole || (driver && !driverOnline)) return;
    if (!navigator.geolocation) {
      setStatus("unavailable");
      return;
    }
    setStatus("idle");
    navigator.geolocation.getCurrentPosition(applyPosition, handleGeoError, {
      enableHighAccuracy: true,
      maximumAge: 30_000,
      timeout: 10_000,
    });
  }, [applyPosition, driver, driverOnline, handleGeoError, isSupportedRole]);

  useEffect(() => {
    if (!isSupportedRole || !pageVisible || (driver && !driverOnline) || !navigator.geolocation) return;
    const requestId = window.setTimeout(requestLocation, 0);
    return () => window.clearTimeout(requestId);
  }, [driver, driverOnline, isSupportedRole, pageVisible, requestLocation]);

  useEffect(() => {
    if (!isSupportedRole || !pageVisible || (driver && !driverOnline) || status !== "granted" || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(applyPosition, handleGeoError, {
      enableHighAccuracy: true,
      maximumAge: 15_000,
      timeout: 20_000,
    });
    return () => navigator.geolocation.clearWatch(watchId);
  }, [applyPosition, driver, driverOnline, handleGeoError, isSupportedRole, pageVisible, status]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isSupportedRole || (driver && !driverOnline)) {
      markerRef.current?.remove();
      accuracyRef.current?.remove();
      markerRef.current = null;
      accuracyRef.current = null;
      return;
    }
    const latLng: L.LatLngExpression = [location.lat, location.lon];
    if (!markerRef.current) {
      markerRef.current = L.marker(latLng, { icon: selfIcon(location.heading, driver), zIndexOffset: 1200 }).addTo(map);
    } else {
      markerRef.current.setLatLng(latLng).setIcon(selfIcon(location.heading, driver));
    }
    if (!accuracyRef.current) {
      accuracyRef.current = L.circle(latLng, {
        radius: Math.min(Math.max(location.accuracy, 35), 3000),
        color: "#2563EB",
        weight: 1.5,
        fillColor: "#60A5FA",
        fillOpacity: 0.2,
      }).addTo(map);
    } else {
      accuracyRef.current.setLatLng(latLng).setRadius(Math.min(Math.max(location.accuracy, 35), 3000));
    }
  }, [driver, driverOnline, isSupportedRole, location]);

  const recenter = () => {
    if (driver && !driverOnline) return;
    requestLocation();
    mapRef.current?.flyTo([location.lat, location.lon], 16, { duration: 0.7 });
  };

  const saveCurrentPin = () => {
    try {
      window.localStorage.setItem(savedKey, JSON.stringify({ ...location, source: "saved" }));
      setSavedPin({ ...location, source: "saved" });
      setLocation((current) => ({ ...current, source: "saved" }));
    } catch {
      // A private pin is still usable for this session if storage is unavailable.
    }
  };

  const toggleDriverAvailability = () => {
    const next = !driverOnline;
    setDriverOnline(next);
    try { window.localStorage.setItem(availabilityKey, next ? "online" : "offline"); } catch { /* ignore */ }
    if (next) requestLocation();
  };

  const statusMessage =
    status === "denied"
      ? "Location permission is denied. Using your saved or Accra fallback pin."
      : status === "timeout" || status === "unavailable"
        ? "GPS is weak or unavailable. Using your saved/fallback pin; you can drop one manually."
        : status === "granted"
          ? `GPS live · ±${Math.round(location.accuracy)}m accuracy`
          : "Requesting your location…";
  const fallbackLabel = savedPin ? "Saved GhanaPostGPS pin" : state.currentUser?.ghanaPostGps || "Accra market hub fallback";

  return (
    <div className="w-full bg-slate-200">
      <div className={`relative w-full overflow-hidden bg-slate-200 ${compact ? "h-[360px] sm:h-[390px]" : "h-[410px] sm:h-[460px]"}`}>
        <div ref={containerRef} className="h-full w-full" />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3">
          <div className="pointer-events-auto max-w-md rounded-xl border border-blue-200 bg-white/95 px-3 py-2 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#0F1E36]"><MapPin className="h-4 w-4 text-[#1D56D8]" /> Your Location · {role}</div>
            <p className="mt-1 text-[10px] font-semibold text-slate-600">{statusMessage}</p>
            {status !== "granted" && <p className="mt-0.5 text-[10px] text-slate-500">Fallback: {fallbackLabel}</p>}
          </div>
          <div className="pointer-events-auto flex flex-wrap justify-end gap-1.5">
            <button type="button" onClick={recenter} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-blue-200 bg-white/95 px-3 py-2 text-[11px] font-bold text-[#1D56D8] shadow-sm"><Crosshair className="h-3.5 w-3.5" /> Re-center</button>
            <button type="button" onClick={() => setManualPinMode((value) => !value)} className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-bold shadow-sm ${manualPinMode ? "border-amber-400 bg-amber-50 text-amber-800" : "border-slate-200 bg-white/95 text-slate-700"}`}><MapPin className="h-3.5 w-3.5" /> {manualPinMode ? "Tap map to drop" : "Drop Pin"}</button>
            <button type="button" onClick={saveCurrentPin} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-white/95 px-3 py-2 text-[11px] font-bold text-emerald-700 shadow-sm"><Save className="h-3.5 w-3.5" /> Save Pin</button>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-end justify-between gap-2 p-3">
          <div className="pointer-events-auto rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-[10px] font-semibold text-slate-600 shadow-sm"><ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />Private to this {role} account · idle location is never public</div>
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
            {driver && <button type="button" onClick={toggleDriverAvailability} className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-extrabold shadow-sm ${driverOnline ? "bg-emerald-600 text-white" : "bg-slate-700 text-white"}`}><Radio className="h-3.5 w-3.5" /> {driverOnline ? "Online / Idle" : "Offline / Hidden"}</button>}
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-[10px] font-bold text-slate-700 shadow-sm"><input type="checkbox" checked={telemetryOptIn} onChange={(event) => { const value = event.target.checked; setTelemetryOptIn(value); try { window.localStorage.setItem(telemetryKey, String(value)); } catch { /* ignore */ } }} /> <WifiOff className="h-3.5 w-3.5" /> Cache standby telemetry</label>
          </div>
        </div>
      </div>
    </div>
  );
}
