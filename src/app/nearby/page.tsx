"use client";

import { useEffect, useState, useCallback } from "react";
import { useApp } from "@/components/AppProvider";
import { AccommodationCard, AccommodationCardItem } from "@/components/AccommodationCard";
import { InteractiveMap } from "@/components/InteractiveMap";
import { Crosshair, MapPin, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";

const RADII = [
  { value: 500, label: "500 ม." },
  { value: 1000, label: "1 กม." },
  { value: 2000, label: "2 กม." },
  { value: 3000, label: "3 กม." },
  { value: 5000, label: "5 กม." },
  { value: 10000, label: "10 กม." },
  { value: 20000, label: "20 กม." },
];

export default function NearbyPage() {
  const { location, locationStatus, locationError, requestBrowserLocation, setManualLocation, clearLocation } = useApp();
  const [radius, setRadius] = useState(5000);
  const [manualQuery, setManualQuery] = useState("");
  const [manualOptions, setManualOptions] = useState<Array<{ id: string; label: string; latitude: number; longitude: number }>>([]);
  const [results, setResults] = useState<AccommodationCardItem[]>([]);
  const [loading, setLoading] = useState(false);

  const searchNearby = useCallback(async () => {
    if (!location) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/accommodations?lat=${location.latitude}&lng=${location.longitude}&radius=${radius}&sort=distance_asc`
      );
      if (res.ok) {
        const data = await res.json();
        setResults(data.results || []);
      }
    } finally {
      setLoading(false);
    }
  }, [location, radius]);

  useEffect(() => {
    searchNearby();
  }, [searchNearby]);

  const handleManualGeocode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(manualQuery.trim())}`);
    if (res.ok) {
      const data = await res.json();
      setManualOptions(data.results || []);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">ค้นหาที่พักใกล้ตำแหน่งปัจจุบัน</h1>
            <p className="text-xs text-slate-500 mt-1">
              เราขอความยินยอมก่อนอ่านพิกัด GPS และแยกแสดง &ldquo;ระยะทางเส้นตรง&rdquo; ออกจาก &ldquo;เส้นทางเดินทางจริง&rdquo; อย่างชัดเจน
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={requestBrowserLocation}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
            >
              {locationStatus === "requesting" ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
              {location ? "อัปเดตตำแหน่งปัจจุบัน" : "อนุญาตและใช้ตำแหน่งปัจจุบัน"}
            </button>
            {location && (
              <button
                type="button"
                onClick={clearLocation}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                ลบตำแหน่งของฉัน
              </button>
            )}
          </div>
        </div>

        {locationError && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <span>{locationError}</span>
          </div>
        )}

        {location && (
          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-teal-50 px-4 py-3 text-xs text-teal-900">
            <span className="flex items-center gap-1.5 font-semibold">
              <MapPin className="h-4 w-4 text-teal-600" />
              {location.label} ({location.latitude.toFixed(5)}, {location.longitude.toFixed(5)})
            </span>
            {location.accuracy && <span>ความแม่นยำ: ±{location.accuracy} ม.</span>}
            <span>อัปเดตเมื่อ: {new Date(location.updatedAt).toLocaleTimeString("th-TH")}</span>
          </div>
        )}

        {/* Manual Fallback & Radius Selector */}
        <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
          <form onSubmit={handleManualGeocode} className="flex gap-2">
            <input
              type="text"
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              placeholder="หรือระบุตำแหน่งด้วยตนเอง (เช่น BTS อโศก, สยาม, เชียงใหม่)..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
              ตั้งตำแหน่ง
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-700 mr-1">รัศมี:</span>
            {RADII.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRadius(r.value)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  radius === r.value ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {manualOptions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {manualOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setManualLocation({
                    latitude: opt.latitude,
                    longitude: opt.longitude,
                    label: opt.label,
                    source: "MANUAL",
                  });
                  setManualOptions([]);
                }}
                className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
              >
                เลือก: {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Map (Click to Pin Location) */}
      <div className="space-y-2">
        <p className="text-xs text-slate-500">เคล็ดลับ: สามารถคลิกบนแผนที่เพื่อปักหมุดตำแหน่งเริ่มต้นใหม่ได้ทันที</p>
        <InteractiveMap
          center={location ? [location.latitude, location.longitude] : [13.7563, 100.5018]}
          zoom={location ? 13 : 12}
          userLocation={location}
          accommodations={results
            .filter((r) => r.coordinate)
            .map((r) => ({
              id: r.id,
              slug: r.slug,
              title: r.title,
              latitude: r.coordinate!.latitude,
              longitude: r.coordinate!.longitude,
              isDemo: r.isDemo,
            }))}
          heightClass="h-[380px]"
          onMapClick={(lat, lng) =>
            setManualLocation({
              latitude: lat,
              longitude: lng,
              label: "หมุดที่เลือกบนแผนที่",
              source: "MAP_PIN",
            })
          }
        />
      </div>

      {/* Results */}
      {location && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            {loading ? "กำลังค้นหา..." : `พบที่พักภายในรัศมี ${(radius / 1000).toFixed(1)} กม. จำนวน ${results.length} แห่ง`}
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {results.map((item) => (
              <AccommodationCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
