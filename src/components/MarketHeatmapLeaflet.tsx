"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useAgriDev } from "@/context/AgriDevContext";

const CARTO_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();
const CARTO_STREETS_URL =
  process.env.NEXT_PUBLIC_CARTO_RASTER_TILE_URL?.trim() ||
  `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png${CARTO_KEY ? `?key=${encodeURIComponent(CARTO_KEY)}` : ""}`;

export function MarketHeatmapLeaflet({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { state, mobileMenuOpen } = useAgriDev();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const [tileMode, setTileMode] = useState<"streets" | "satellite">("streets");
  const tileRef = useRef<L.TileLayer | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [6.8, -1.05],
      zoom: 7,
      zoomControl: true,
    });
    tileRef.current = L.tileLayer(CARTO_STREETS_URL, {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      maxZoom: 19,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) map.removeLayer(tileRef.current);
    const url =
      tileMode === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : CARTO_STREETS_URL;
    tileRef.current = L.tileLayer(url, {
      attribution:
        tileMode === "satellite"
          ? "Tiles &copy; Esri"
          : "&copy; OpenStreetMap &copy; CARTO",
      maxZoom: 19,
    }).addTo(map);
    tileRef.current.bringToBack();
  }, [tileMode]);

  useEffect(() => {
    const group = layerRef.current;
    if (!group) return;
    group.clearLayers();

    state.markets.forEach((m) => {
      const color =
        m.glutLevel === "High"
          ? "#DC2626"
          : m.glutLevel === "Medium"
            ? "#D97706"
            : "#059669";
      const isSelected = m.id === selectedId;

      L.circle([m.lat, m.lon], {
        radius: m.glutLevel === "High" ? 26000 : m.glutLevel === "Medium" ? 18000 : 12000,
        color,
        weight: isSelected ? 3 : 1.5,
        fillColor: color,
        fillOpacity: isSelected ? 0.34 : 0.2,
      })
        .on("click", () => {
          onSelect(m.id);
          mapRef.current?.flyTo([m.lat, m.lon], 11, { duration: 0.7 });
        })
        .bindTooltip(
          `<strong>${m.name}</strong><br/>${m.cratesAvailable} crates · ${m.rescueTierRatioPct}% Rescue`,
          { direction: "top" }
        )
        .addTo(group);

      L.circleMarker([m.lat, m.lon], {
        radius: isSelected ? 9 : 6.5,
        color: "#FFFFFF",
        weight: 2.5,
        fillColor: color,
        fillOpacity: 1,
      })
        .on("click", () => onSelect(m.id))
        .addTo(group);
    });

    // Privacy: Heatmap shows ONLY aggregate regional market glut circles — never individual user pins.
  }, [state.markets, selectedId, onSelect]);

  return (
    <div className="relative h-[410px] w-full overflow-hidden">
      <div className="relative z-0 isolate h-full w-full">
        <div ref={containerRef} className="h-full w-full" />
      </div>
      {!mobileMenuOpen && (
        <div className="no-scrollbar absolute right-3 top-3 z-20 flex max-w-[calc(100%-1.5rem)] items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white/95 p-1 pr-[max(0.25rem,env(safe-area-inset-right))] shadow-sm">
          <button
            type="button"
            onClick={() => setTileMode("streets")}
            className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-bold md:min-h-[30px] md:px-2.5 md:py-1 md:text-[10px] ${
              tileMode === "streets" ? "bg-[#0F1E36] text-white" : "text-slate-600"
            }`}
          >
            Streets
          </button>
          <button
            type="button"
            onClick={() => setTileMode("satellite")}
            className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-bold md:min-h-[30px] md:px-2.5 md:py-1 md:text-[10px] ${
              tileMode === "satellite" ? "bg-[#0F1E36] text-white" : "text-slate-600"
            }`}
          >
            Satellite
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.flyTo([5.59, -0.2], 12, { duration: 0.8 })}
            className="min-h-[44px] shrink-0 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-[#1D56D8] md:min-h-[30px] md:px-2 md:py-1 md:text-[10px]"
          >
            Accra
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.flyTo([6.8, -1.05], 7, { duration: 0.8 })}
            className="min-h-[44px] shrink-0 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 md:min-h-[30px] md:px-2 md:py-1 md:text-[10px]"
          >
            Ghana
          </button>
        </div>
      )}
    </div>
  );
}
