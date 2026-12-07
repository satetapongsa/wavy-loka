"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search, Crosshair, Loader2, TrainFront } from "lucide-react";
import { useApp } from "./AppProvider";
import { UI_TEXT } from "@/lib/i18n";

interface GeocodeSuggestion {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  source: string;
  kind: string;
}

export function SmartSearchBar({
  initialQuery = "",
  compact = false,
}: {
  initialQuery?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const { language, location, locationStatus, requestBrowserLocation, setManualLocation } = useApp();
  const t = UI_TEXT[language];

  const [query, setQuery] = useState(initialQuery);
  const [periodType, setPeriodType] = useState<"MONTHLY" | "DAILY" | "">("");
  const [maxPrice, setMaxPrice] = useState("");
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.results || []);
        }
      } catch {}
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (periodType) params.set("periodType", periodType);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (selectedCoords) {
      params.set("lat", String(selectedCoords.lat));
      params.set("lng", String(selectedCoords.lng));
      params.set("radius", "5000");
    }
    router.push(`/search?${params.toString()}`);
  };

  const handleUseCurrentLocation = () => {
    requestBrowserLocation();
    if (location) {
      router.push(`/nearby?lat=${location.latitude}&lng=${location.longitude}&radius=3000`);
    }
  };

  return (
    <div ref={wrapperRef} className={`w-full ${compact ? "" : "mx-auto max-w-4xl"}`}>
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedCoords(null);
                setShowSuggestions(true);
              }}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl bg-zinc-50 py-3 pl-11 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:bg-zinc-800"
            />

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setQuery(s.label);
                      setSelectedCoords({ lat: s.latitude, lng: s.longitude });
                      setManualLocation({
                        latitude: s.latitude,
                        longitude: s.longitude,
                        label: s.label,
                        source: "MANUAL",
                      });
                      setShowSuggestions(false);
                    }}
                    className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-orange-50 dark:hover:bg-zinc-800"
                  >
                    {s.kind === "TRANSIT_STATION" ? (
                      <TrainFront className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                    ) : (
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">{s.label}</p>
                      <p className="text-[11px] text-zinc-400">{s.source}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {!compact && (
            <div className="flex items-center gap-2">
              <select
                value={periodType}
                onChange={(e) => setPeriodType(e.target.value as "MONTHLY" | "DAILY" | "")}
                className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm text-zinc-700 focus:outline-none focus:ring-2 focus:ring-orange-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                aria-label="ระยะเวลาเช่า"
              >
                <option value="">{t.allPeriods}</option>
                <option value="MONTHLY">{t.monthly}</option>
                <option value="DAILY">{t.daily}</option>
              </select>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={t.maxBudget}
                className="w-32 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-3 text-sm font-medium text-orange-800 hover:bg-orange-100 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300"
              title="ใช้ตำแหน่งปัจจุบันของฉัน"
            >
              {locationStatus === "requesting" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Crosshair className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">{t.nearMe}</span>
            </button>
            <button
              type="submit"
              className="flex-1 md:flex-initial rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
            >
              {t.searchBtn}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
