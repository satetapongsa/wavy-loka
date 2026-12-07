"use client";

import { useEffect, useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { useApp } from "./AppProvider";
import { AccommodationCard, AccommodationCardItem } from "./AccommodationCard";

interface RecommendationItem {
  accommodation: AccommodationCardItem;
  score: number;
  distanceMeters: number | null;
  estimatedCommuteMinutes: number | null;
  nearestStation: { nameTh: string; lineNameTh: string; distanceMeters: number } | null;
  reasons: string[];
}

export function HomeRecommendations() {
  const { location } = useApp();
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (location) {
      params.set("lat", String(location.latitude));
      params.set("lng", String(location.longitude));
    }
    fetch(`/api/recommendations?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setItems(d.recommendations || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [location]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        กำลังวิเคราะห์ที่พักที่เหมาะสม...
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {items.map((rec) => (
        <div key={rec.accommodation.id} className="flex flex-col gap-2">
          <div className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50/80 px-3 py-2 text-xs text-orange-900 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-200">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600 dark:text-orange-400" />
            <span>{rec.reasons.join(" • ")}</span>
          </div>
          <AccommodationCard
            item={{
              ...rec.accommodation,
              distanceMeters: rec.distanceMeters,
              nearestStation: rec.nearestStation
                ? { ...rec.nearestStation, colorHex: "#0f766e" }
                : null,
              primaryPrice: (rec.accommodation as unknown as { prices?: AccommodationCardItem["primaryPrice"][] }).prices?.[0] ?? null,
            }}
          />
        </div>
      ))}
    </div>
  );
}
