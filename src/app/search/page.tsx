"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AccommodationCard, AccommodationCardItem } from "@/components/AccommodationCard";
import { InteractiveMap } from "@/components/InteractiveMap";
import { SmartSearchBar } from "@/components/SmartSearchBar";
import { useApp } from "@/components/AppProvider";
import { formatTHB, PERIOD_LABELS } from "@/lib/i18n";
import { Bookmark, Filter, LayoutGrid, Map as MapIcon, RotateCcw, Loader2, MapPin, TrainFront } from "lucide-react";

interface CategoryOption {
  id: string;
  slug: string;
  nameTh: string;
}

const AMENITY_FILTERS = [
  { key: "furnished", label: "มีเฟอร์นิเจอร์" },
  { key: "airCon", label: "เครื่องปรับอากาศ" },
  { key: "waterHeater", label: "เครื่องทำน้ำอุ่น" },
  { key: "wifi", label: "Wi-Fi" },
  { key: "parking", label: "ที่จอดรถ" },
  { key: "elevator", label: "ลิฟต์" },
  { key: "fitness", label: "ฟิตเนส" },
  { key: "pool", label: "สระว่ายน้ำ" },
  { key: "security", label: "รปภ. 24 ชม." },
  { key: "cctv", label: "CCTV" },
  { key: "petFriendly", label: "อนุญาตสัตว์เลี้ยง" },
  { key: "smokingAllowed", label: "อนุญาตสูบบุหรี่" },
  { key: "kitchen", label: "มีห้องครัว" },
  { key: "washingMachine", label: "มีเครื่องซักผ้า" },
  { key: "balcony", label: "มีระเบียง" },
];

function SearchPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, location } = useApp();

  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [results, setResults] = useState<AccommodationCardItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [resolvedLocation, setResolvedLocation] = useState<{ label: string; latitude: number; longitude: number; source: string } | null>(null);
  const [vicinityRadius, setVicinityRadius] = useState<number>(Number(searchParams.get("radius") || 5000));
  const [showTransitStations, setShowTransitStations] = useState(true);
  const [drawCircleMode, setDrawCircleMode] = useState(false);
  const [drawRadiusMeters, setDrawRadiusMeters] = useState(2000);
  const [transitStations, setTransitStations] = useState<Array<{ id: string; nameTh: string; lineNameTh: string; colorHex: string; latitude: number; longitude: number }>>([]);

  // Filter states initialized from URL
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [periodType, setPeriodType] = useState(searchParams.get("periodType") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [bedrooms, setBedrooms] = useState(searchParams.get("bedrooms") || "");
  const [bathrooms, setBathrooms] = useState(searchParams.get("bathrooms") || "");
  const [minArea, setMinArea] = useState(searchParams.get("minArea") || "");
  const [guests, setGuests] = useState(searchParams.get("guests") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "popularity");
  const [includeDemo, setIncludeDemo] = useState(searchParams.get("includeDemo") !== "false");
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get("verifiedOnly") === "true");
  const [waterIncluded, setWaterIncluded] = useState(searchParams.get("waterIncluded") === "true");
  const [electricityIncluded, setElectricityIncluded] = useState(searchParams.get("electricityIncluded") === "true");
  const [readyToMoveIn, setReadyToMoveIn] = useState(searchParams.get("readyToMoveIn") === "true");
  const [hasRealPhoto, setHasRealPhoto] = useState(searchParams.get("hasRealPhoto") === "true");
  const [amenities, setAmenities] = useState<Record<string, boolean>>({});
  const [areaCenter, setAreaCenter] = useState<{ lat: number; lng: number; radius: number } | null>(() => {
    const lat = searchParams.get("lat");
    const lng = searchParams.get("lng");
    const radius = searchParams.get("radius");
    return lat && lng ? { lat: Number(lat), lng: Number(lng), radius: Number(radius || 5000) } : null;
  });

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
    fetch("/api/transit")
      .then((r) => r.json())
      .then((d) => {
        const list = (d.lines || []).flatMap((l: { nameTh: string; colorHex: string; stations: Array<{ id: string; nameTh: string; latitude: number; longitude: number }> }) =>
          l.stations.map((s) => ({
            id: s.id,
            nameTh: s.nameTh,
            lineNameTh: l.nameTh,
            colorHex: l.colorHex,
            latitude: s.latitude,
            longitude: s.longitude,
          }))
        );
        setTransitStations(list);
      })
      .catch(() => {});
  }, []);

  const buildQueryParams = useCallback(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (category) p.set("category", category);
    if (periodType) p.set("periodType", periodType);
    if (minPrice) p.set("minPrice", minPrice);
    if (maxPrice) p.set("maxPrice", maxPrice);
    if (bedrooms) p.set("bedrooms", bedrooms);
    if (bathrooms) p.set("bathrooms", bathrooms);
    if (minArea) p.set("minArea", minArea);
    if (guests) p.set("guests", guests);
    if (sort) p.set("sort", sort);
    if (!includeDemo) p.set("includeDemo", "false");
    if (verifiedOnly) p.set("verifiedOnly", "true");
    if (waterIncluded) p.set("waterIncluded", "true");
    if (electricityIncluded) p.set("electricityIncluded", "true");
    if (readyToMoveIn) p.set("readyToMoveIn", "true");
    if (hasRealPhoto) p.set("hasRealPhoto", "true");
    for (const [k, v] of Object.entries(amenities)) {
      if (v) p.set(k, "true");
    }
    if (areaCenter) {
      p.set("lat", String(areaCenter.lat));
      p.set("lng", String(areaCenter.lng));
      p.set("radius", String(areaCenter.radius));
    } else if (q) {
      p.set("radius", String(vicinityRadius));
    } else if (location) {
      p.set("lat", String(location.latitude));
      p.set("lng", String(location.longitude));
    }
    return p;
  }, [
    q, category, periodType, minPrice, maxPrice, bedrooms, bathrooms, minArea, guests, sort,
    includeDemo, verifiedOnly, waterIncluded, electricityIncluded, readyToMoveIn, hasRealPhoto,
    amenities, areaCenter, location, vicinityRadius,
  ]);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const p = buildQueryParams();
      const res = await fetch(`/api/accommodations?${p.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.results || []);
        setTotal(data.total || 0);
        setResolvedLocation(data.resolvedLocation ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const handleClearFilters = () => {
    setQ("");
    setCategory("");
    setPeriodType("");
    setMinPrice("");
    setMaxPrice("");
    setBedrooms("");
    setBathrooms("");
    setMinArea("");
    setGuests("");
    setSort("popularity");
    setIncludeDemo(true);
    setVerifiedOnly(false);
    setWaterIncluded(false);
    setElectricityIncluded(false);
    setReadyToMoveIn(false);
    setHasRealPhoto(false);
    setAmenities({});
    setAreaCenter(null);
    router.replace("/search");
  };

  const handleSaveSearch = async () => {
    if (!user) {
      router.push("/auth/login");
      return;
    }
    const p = buildQueryParams();
    const res = await fetch("/api/user/saved-searches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: q || category || "การค้นหาที่พักของฉัน",
        queryJson: p.toString(),
        resultCount: total,
        enableAlert: true,
      }),
    });
    if (res.ok) {
      setSaveMessage("บันทึกการค้นหาและเปิดแจ้งเตือนเรียบร้อยแล้ว");
      setTimeout(() => setSaveMessage(null), 3500);
    }
  };

  const mapMarkers = results
    .filter((r) => r.coordinate)
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      latitude: r.coordinate!.latitude,
      longitude: r.coordinate!.longitude,
      priceText: r.primaryPrice
        ? `${formatTHB(r.primaryPrice.amount)} ${PERIOD_LABELS[r.primaryPrice.periodType]?.th || ""}`
        : "ยังไม่ระบุราคา",
      sourceLabel: r.isDemo ? "ข้อมูลตัวอย่าง (Demo)" : r.sourceType,
      isDemo: r.isDemo,
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <SmartSearchBar initialQuery={q} compact />

      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            พบที่พัก {total} รายการ
          </h1>
          {resolvedLocation && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs text-orange-900 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-200">
              <MapPin className="h-3.5 w-3.5 text-orange-600 shrink-0" />
              <span>ละแวก: <strong>{resolvedLocation.label}</strong></span>
              <select
                value={vicinityRadius}
                onChange={(e) => setVicinityRadius(Number(e.target.value))}
                className="rounded-md border border-orange-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-800 dark:border-orange-800 dark:bg-zinc-800 dark:text-zinc-100"
                aria-label="รัศมีการค้นหา"
              >
                <option value={1000}>รัศมี 1 กม.</option>
                <option value={3000}>รัศมี 3 กม.</option>
                <option value={5000}>รัศมี 5 กม.</option>
                <option value={10000}>รัศมี 10 กม.</option>
              </select>
            </div>
          )}
          {saveMessage && (
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              {saveMessage}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveSearch}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Bookmark className="h-3.5 w-3.5 text-teal-600" />
            บันทึกการค้นหา
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800"
            aria-label="เรียงลำดับ"
          >
            <option value="popularity">เรียงตามความนิยม</option>
            <option value="price_asc">ราคาถูกที่สุด</option>
            <option value="price_desc">ราคาแพงที่สุด</option>
            <option value="distance_asc">ระยะทางใกล้ที่สุด</option>
            <option value="rating_desc">คะแนนรีวิวสูงที่สุด</option>
            <option value="newest">ประกาศใหม่ล่าสุด</option>
          </select>

          <div className="flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === "list" ? "bg-white text-teal-700 shadow-xs" : "text-slate-600"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              รายการ
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === "map" ? "bg-white text-teal-700 shadow-xs" : "text-slate-600"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              แผนที่
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Filters Sidebar + Results */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Sidebar Filters */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 h-fit">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="flex items-center gap-1.5 font-bold text-sm text-slate-900">
              <Filter className="h-4 w-4 text-teal-600" />
              ตัวกรองการค้นหา
            </span>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              ล้างทั้งหมด
            </button>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">หมวดหมู่ที่พัก</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <option value="">ทุกหมวดหมู่ (23 ประเภท)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.nameTh}</option>
              ))}
            </select>
          </div>

          {/* Period & Price Range */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">ช่วงเวลาและราคา (บาท)</label>
            <select
              value={periodType}
              onChange={(e) => setPeriodType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <option value="">ทุกรูปแบบราคา</option>
              <option value="DAILY">ราคาต่อวัน</option>
              <option value="WEEKLY">ราคาต่อสัปดาห์</option>
              <option value="MONTHLY">ราคาต่อเดือน</option>
              <option value="YEARLY">ราคาต่อปี</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="ต่ำสุด"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="สูงสุด"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Room Specs */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">ห้องนอนขั้นต่ำ</label>
              <input
                type="number"
                min={0}
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">ห้องน้ำขั้นต่ำ</label>
              <input
                type="number"
                min={0}
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">พื้นที่ขั้นต่ำ (ตร.ม.)</label>
              <input
                type="number"
                min={0}
                value={minArea}
                onChange={(e) => setMinArea(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">ผู้เข้าพัก (คน)</label>
              <input
                type="number"
                min={1}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Integrity & Contract Filters */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <span className="block text-xs font-semibold text-slate-700">เงื่อนไขและความน่าเชื่อถือ</span>
            {[
              { label: "แสดงข้อมูลตัวอย่าง (Demo)", checked: includeDemo, onChange: setIncludeDemo },
              { label: "เฉพาะประกาศที่ยืนยันแล้ว", checked: verifiedOnly, onChange: setVerifiedOnly },
              { label: "พร้อมเข้าอยู่ทันที", checked: readyToMoveIn, onChange: setReadyToMoveIn },
              { label: "รวมค่าน้ำ", checked: waterIncluded, onChange: setWaterIncluded },
              { label: "รวมค่าไฟ", checked: electricityIncluded, onChange: setElectricityIncluded },
              { label: "มีรูปภาพจริง", checked: hasRealPhoto, onChange: setHasRealPhoto },
            ].map((item) => (
              <label key={item.label} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                {item.label}
              </label>
            ))}
          </div>

          {/* Amenities */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <span className="block text-xs font-semibold text-slate-700">สิ่งอำนวยความสะดวก</span>
            <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto pr-1">
              {AMENITY_FILTERS.map((am) => (
                <label key={am.key} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(amenities[am.key])}
                    onChange={(e) => setAmenities((prev) => ({ ...prev, [am.key]: e.target.checked }))}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  {am.label}
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Results Panel */}
        <div className="lg:col-span-3 space-y-6">
          {viewMode === "map" && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <label className="inline-flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showTransitStations}
                    onChange={(e) => setShowTransitStations(e.target.checked)}
                    className="rounded border-zinc-300 text-orange-600 focus:ring-orange-500"
                  />
                  <TrainFront className="h-4 w-4 text-orange-600" />
                  แสดงสถานีรถไฟฟ้า BTS / MRT / ARL / SRT บนแผนที่
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawCircleMode(!drawCircleMode)}
                    className={`rounded-lg border px-3 py-1.5 font-semibold transition ${
                      drawCircleMode
                        ? "border-orange-600 bg-orange-600 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    {drawCircleMode ? "กำลังเลือกจุดวาดวงกลม (คลิกบนแผนที่)" : "วาดวงกลมค้นหาบนแผนที่"}
                  </button>
                  {drawCircleMode && (
                    <select
                      value={drawRadiusMeters}
                      onChange={(e) => {
                        const r = Number(e.target.value);
                        setDrawRadiusMeters(r);
                        if (areaCenter) setAreaCenter({ ...areaCenter, radius: r });
                      }}
                      className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    >
                      <option value={1000}>รัศมี 1 กม.</option>
                      <option value={2000}>รัศมี 2 กม.</option>
                      <option value={3000}>รัศมี 3 กม.</option>
                      <option value={5000}>รัศมี 5 กม.</option>
                    </select>
                  )}
                </div>
              </div>
              <InteractiveMap
                center={
                  areaCenter
                    ? [areaCenter.lat, areaCenter.lng]
                    : resolvedLocation
                    ? [resolvedLocation.latitude, resolvedLocation.longitude]
                    : location
                    ? [location.latitude, location.longitude]
                    : [13.7563, 100.5018]
                }
                userLocation={
                  resolvedLocation
                    ? { latitude: resolvedLocation.latitude, longitude: resolvedLocation.longitude }
                    : location
                }
                accommodations={mapMarkers}
                stations={showTransitStations ? transitStations : []}
                searchCircle={
                  areaCenter
                    ? { latitude: areaCenter.lat, longitude: areaCenter.lng, radiusMeters: areaCenter.radius }
                    : null
                }
                heightClass="h-[520px]"
                onMapClick={
                  drawCircleMode
                    ? (lat, lng) => setAreaCenter({ lat, lng, radius: drawRadiusMeters })
                    : undefined
                }
                onBoundsSearch={(lat, lng, radius) => setAreaCenter({ lat, lng, radius })}
              />
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-slate-500 gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
              กำลังค้นหาที่พักจากฐานข้อมูล...
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
              <p className="font-bold text-slate-800">ไม่พบที่พักที่ตรงกับเงื่อนไขการค้นหา</p>
              <p className="text-xs text-slate-500">
                ลองปรับช่วงราคา ล้างตัวกรอง หรือเปิดแสดงข้อมูลตัวอย่าง (Demo) เพื่อดูตัวอย่างในพื้นที่อื่น
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {results.map((item) => (
                <AccommodationCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">กำลังโหลดหน้าค้นหา...</div>}>
      <SearchPageInner />
    </Suspense>
  );
}
