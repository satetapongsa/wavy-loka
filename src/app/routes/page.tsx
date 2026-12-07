"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { InteractiveMap } from "@/components/InteractiveMap";
import { formatDistance } from "@/lib/geo";
import { RouteOption } from "@/lib/routing";
import { Crosshair, Loader2, Navigation, TrainFront, Footprints, Car, Bike, Info } from "lucide-react";

function RoutePlannerInner() {
  const searchParams = useSearchParams();
  const { location, requestBrowserLocation } = useApp();

  const [originLat, setOriginLat] = useState<string>(searchParams.get("originLat") || "");
  const [originLng, setOriginLng] = useState<string>(searchParams.get("originLng") || "");
  const [originLabel, setOriginLabel] = useState<string>("ตำแหน่งปัจจุบัน");

  const [destLat, setDestLat] = useState<string>(searchParams.get("destLat") || "13.7392");
  const [destLng, setDestLng] = useState<string>(searchParams.get("destLng") || "100.5621");
  const [destLabel, setDestLabel] = useState<string>(searchParams.get("destName") || "ที่พักปลายทาง (ย่านอโศก)");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [straightLineMeters, setStraightLineMeters] = useState<number | null>(null);
  const [options, setOptions] = useState<RouteOption[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  useEffect(() => {
    if (location && !originLat && !originLng) {
      setOriginLat(String(location.latitude));
      setOriginLng(String(location.longitude));
      setOriginLabel(location.label);
    }
  }, [location, originLat, originLng]);

  const calculateRoutes = useCallback(async () => {
    const oLat = Number(originLat);
    const oLng = Number(originLng);
    const dLat = Number(destLat);
    const dLng = Number(destLng);
    if (!Number.isFinite(oLat) || !Number.isFinite(oLng) || !Number.isFinite(dLat) || !Number.isFinite(dLng)) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/routes/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originLat: oLat,
          originLng: oLng,
          destinationLat: dLat,
          destinationLng: dLng,
          originLabel,
          destinationLabel: destLabel,
          accommodationId: searchParams.get("accId") || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ไม่สามารถคำนวณเส้นทางได้");
      } else {
        setStraightLineMeters(data.straightLineMeters);
        setOptions(data.options || []);
        setSelectedOptionId(data.options?.[0]?.id ?? null);
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อระบบคำนวณเส้นทาง");
    } finally {
      setLoading(false);
    }
  }, [originLat, originLng, destLat, destLng, originLabel, destLabel, searchParams]);

  useEffect(() => {
    if (originLat && originLng && destLat && destLng) {
      calculateRoutes();
    }
  }, [calculateRoutes, originLat, originLng, destLat, destLng]);

  const selectedOption = options.find((o) => o.id === selectedOptionId) ?? options[0];

  const routeLines =
    selectedOption?.segments
      .filter((s) => s.geometry && s.geometry.length >= 2)
      .map((s) => ({
        color: s.mode === "RAIL" ? s.lineColor || "#0f766e" : s.mode === "WALK" ? "#0284c7" : "#334155",
        dashed: s.mode === "WALK",
        points: s.geometry!,
      })) || [];

  const getModeIcon = (mode: string) => {
    if (mode === "WALKING") return <Footprints className="h-4 w-4 text-sky-600" />;
    if (mode === "CYCLING") return <Bike className="h-4 w-4 text-emerald-600" />;
    if (mode === "MULTIMODAL" || mode === "TRANSIT") return <TrainFront className="h-4 w-4 text-teal-600" />;
    return <Car className="h-4 w-4 text-slate-700" />;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <Navigation className="h-6 w-6 text-teal-600" />
              ระบบคำนวณและเปรียบเทียบเส้นทางเดินทาง
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              เปรียบเทียบเส้นทางเดินเท้า รถไฟฟ้า BTS/MRT/ARL/SRT จักรยาน และรถยนต์ ด้วยข้อมูลโครงข่ายถนน OSRM จริง
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              requestBrowserLocation();
              if (location) {
                setOriginLat(String(location.latitude));
                setOriginLng(String(location.longitude));
                setOriginLabel(location.label);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <Crosshair className="h-4 w-4" />
            ใช้ตำแหน่งปัจจุบันเป็นจุดเริ่มต้น
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <span className="block text-xs font-bold text-slate-700">จุดเริ่มต้น ({originLabel})</span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Origin Lat (เช่น 13.7456)"
                value={originLat}
                onChange={(e) => setOriginLat(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Origin Lng (เช่น 100.5341)"
                value={originLng}
                onChange={(e) => setOriginLng(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <span className="block text-xs font-bold text-slate-700">ปลายทาง ({destLabel})</span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Dest Lat"
                value={destLat}
                onChange={(e) => setDestLat(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Dest Lng"
                value={destLng}
                onChange={(e) => setDestLng(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={calculateRoutes}
            disabled={loading || !originLat || !originLng}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {loading ? "กำลังคำนวณ..." : "คำนวณเส้นทาง"}
          </button>
          {!originLat && (
            <button
              type="button"
              onClick={() => {
                setOriginLat("13.7456");
                setOriginLng("100.5341");
                setOriginLabel("BTS สยาม (จุดทดสอบ)");
              }}
              className="text-xs font-medium text-teal-700 underline"
            >
              หรือใช้ BTS สยามเป็นจุดเริ่มต้น
            </button>
          )}
        </div>

        {error && <p className="text-xs text-rose-600">{error}</p>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Route Options List */}
        <div className="space-y-3">
          {straightLineMeters !== null && (
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
              ระยะทางเส้นตรง (Straight-Line): <strong>{formatDistance(straightLineMeters)}</strong>
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> กำลังคำนวณตัวเลือกการเดินทาง...
            </div>
          ) : (
            options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedOptionId(opt.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selectedOption?.id === opt.id
                    ? "border-teal-500 bg-teal-50/50 shadow-sm"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-bold text-sm text-slate-900">
                    {getModeIcon(opt.mode)}
                    {opt.strategyLabelTh}
                  </span>
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                    ~{opt.totalDurationMinutes} นาที
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>ระยะทางตามเส้นทาง: {formatDistance(opt.totalDistanceMeters)}</span>
                  {opt.estimatedFareThb !== null && <span>ค่าโดยสารประมาณ: ฿{opt.estimatedFareThb}</span>}
                  {opt.transferCount > 0 && <span>เปลี่ยนสาย {opt.transferCount} ครั้ง</span>}
                </div>

                <p className="mt-2 text-[11px] text-slate-400 flex items-start gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  {opt.disclaimer}
                </p>

                {selectedOption?.id === opt.id && (
                  <div className="mt-3 space-y-1.5 border-t border-teal-200/70 pt-3 text-xs">
                    {opt.segments.map((seg, idx) => (
                      <div key={idx} className="flex items-center justify-between text-slate-700">
                        <span>{seg.label}</span>
                        <span className="font-semibold shrink-0 ml-2">{seg.durationMinutes} นาที</span>
                      </div>
                    ))}
                  </div>
                )}
              </button>
            ))
          )}
        </div>

        {/* Map */}
        <div className="lg:col-span-2">
          <InteractiveMap
            center={[Number(destLat) || 13.7563, Number(destLng) || 100.545]}
            zoom={13}
            userLocation={
              originLat && originLng
                ? { latitude: Number(originLat), longitude: Number(originLng) }
                : location
            }
            accommodations={[
              {
                id: "dest",
                slug: "search",
                title: destLabel,
                latitude: Number(destLat) || 13.7392,
                longitude: Number(destLng) || 100.5621,
              },
            ]}
            routeLines={routeLines}
            heightClass="h-[520px]"
          />
        </div>
      </div>
    </div>
  );
}

export default function RoutesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">กำลังโหลดระบบวางแผนเส้นทาง...</div>}>
      <RoutePlannerInner />
    </Suspense>
  );
}
