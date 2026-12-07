"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";

export interface MapMarkerItem {
  id: string;
  slug: string;
  title: string;
  latitude: number;
  longitude: number;
  priceText?: string;
  sourceLabel?: string;
  isDemo?: boolean;
}

export interface MapStationItem {
  id: string;
  nameTh: string;
  lineNameTh: string;
  colorHex: string;
  latitude: number;
  longitude: number;
}

export interface MapRouteLine {
  color: string;
  dashed?: boolean;
  points: [number, number][];
}

export interface InteractiveMapProps {
  center?: [number, number];
  zoom?: number;
  userLocation?: { latitude: number; longitude: number; accuracy?: number } | null;
  accommodations?: MapMarkerItem[];
  stations?: MapStationItem[];
  routeLines?: MapRouteLine[];
  searchCircle?: { latitude: number; longitude: number; radiusMeters: number } | null;
  heightClass?: string;
  onMapClick?: (lat: number, lng: number) => void;
  onBoundsSearch?: (centerLat: number, centerLng: number, radiusMeters: number) => void;
}

export default function InteractiveMapInner({
  center = [13.7563, 100.5018], // Bangkok default
  zoom = 12,
  userLocation,
  accommodations = [],
  stations = [],
  routeLines = [],
  searchCircle = null,
  heightClass = "h-[460px]",
  onMapClick,
  onBoundsSearch,
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Click handler
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onMapClick) return;
    const handler = (e: L.LeafletMouseEvent) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    };
    map.on("click", handler);
    return () => {
      map.off("click", handler);
    };
  }, [onMapClick]);

  // Update center if userLocation or center changes explicitly
  useEffect(() => {
    if (mapRef.current && center) {
      mapRef.current.setView(center, zoom);
    }
  }, [center[0], center[1], zoom]);

  // Render markers, stations, user location, and route lines
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // User location marker + accuracy circle
    if (userLocation) {
      L.circleMarker([userLocation.latitude, userLocation.longitude], {
        radius: 9,
        color: "#ffffff",
        weight: 3,
        fillColor: "#0284c7",
        fillOpacity: 1,
      })
        .bindPopup("<b>ตำแหน่งของคุณ</b>")
        .addTo(group);

      if (userLocation.accuracy) {
        L.circle([userLocation.latitude, userLocation.longitude], {
          radius: Math.min(userLocation.accuracy, 1000),
          color: "#0284c7",
          weight: 1,
          fillOpacity: 0.1,
        }).addTo(group);
      }
    }

    // Drawn Search Area Circle
    if (searchCircle) {
      L.circle([searchCircle.latitude, searchCircle.longitude], {
        radius: searchCircle.radiusMeters,
        color: "#ea580c",
        weight: 2,
        fillColor: "#f97316",
        fillOpacity: 0.12,
      }).addTo(group);
    }

    // Transit stations
    for (const st of stations) {
      L.circleMarker([st.latitude, st.longitude], {
        radius: 6,
        color: "#ffffff",
        weight: 2,
        fillColor: st.colorHex || "#0f766e",
        fillOpacity: 0.95,
      })
        .bindPopup(`<b>สถานี ${st.nameTh}</b><br/><span style="font-size:11px;color:#475569">${st.lineNameTh}</span>`)
        .addTo(group);
    }

    // Route polylines
    for (const rl of routeLines) {
      if (rl.points.length >= 2) {
        L.polyline(rl.points, {
          color: rl.color,
          weight: 5,
          opacity: 0.85,
          dashArray: rl.dashed ? "8, 8" : undefined,
        }).addTo(group);
      }
    }

    // Accommodation markers
    for (const acc of accommodations) {
      const markerColor = acc.isDemo ? "#d97706" : "#0f766e";
      const m = L.circleMarker([acc.latitude, acc.longitude], {
        radius: 9,
        color: "#ffffff",
        weight: 2.5,
        fillColor: markerColor,
        fillOpacity: 0.95,
      });

      const popupHtml = `
        <div style="min-width:190px;font-family:inherit;">
          <div style="font-weight:700;font-size:13px;color:#0f172a;margin-bottom:4px;">${acc.title}</div>
          ${acc.priceText ? `<div style="font-weight:700;color:#0f766e;font-size:12px;">${acc.priceText}</div>` : ""}
          ${acc.sourceLabel ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">แหล่งข้อมูล: ${acc.sourceLabel}</div>` : ""}
          <a href="/accommodation/${acc.slug}" style="display:inline-block;margin-top:8px;padding:4px 10px;background:#0f172a;color:#fff;border-radius:6px;font-size:11px;text-decoration:none;">ดูรายละเอียด</a>
        </div>
      `;
      m.bindPopup(popupHtml).addTo(group);
    }
  }, [userLocation, accommodations, stations, routeLines, searchCircle]);

  const handleSearchThisArea = () => {
    if (!mapRef.current || !onBoundsSearch) return;
    const c = mapRef.current.getCenter();
    const bounds = mapRef.current.getBounds();
    const ne = bounds.getNorthEast();
    const dist = Math.round(c.distanceTo(ne));
    onBoundsSearch(c.lat, c.lng, Math.min(25000, Math.max(1000, dist)));
  };

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      {onBoundsSearch && (
        <button
          type="button"
          onClick={handleSearchThisArea}
          className="absolute left-1/2 top-3 z-[400] -translate-x-1/2 rounded-full border border-slate-200 bg-white/95 px-4 py-1.5 text-xs font-semibold text-slate-800 shadow-md hover:bg-teal-600 hover:text-white"
        >
          ค้นหาในพื้นที่แผนที่นี้
        </button>
      )}
    </div>
  );
}
