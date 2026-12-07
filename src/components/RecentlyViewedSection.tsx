"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useApp } from "./AppProvider";
import { AccommodationCard, AccommodationCardItem } from "./AccommodationCard";

export function RecentlyViewedSection() {
  const { recentlyViewedIds, language } = useApp();
  const [items, setItems] = useState<AccommodationCardItem[]>([]);

  useEffect(() => {
    if (recentlyViewedIds.length === 0) {
      setItems([]);
      return;
    }
    fetch(`/api/accommodations?ids=${encodeURIComponent(recentlyViewedIds.join(","))}`)
      .then((r) => (r.ok ? r.json() : { results: [] }))
      .then((d) => {
        const byId = new Map<string, AccommodationCardItem>(
          (d.results || []).map((item: AccommodationCardItem) => [item.id, item])
        );
        const ordered = recentlyViewedIds.map((id) => byId.get(id)).filter(Boolean) as AccommodationCardItem[];
        setItems(ordered.slice(0, 3));
      })
      .catch(() => {});
  }, [recentlyViewedIds]);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-5">
        <h2 className="flex items-center gap-2 text-xl font-bold text-zinc-900 dark:text-zinc-100">
          <Clock className="h-5 w-5 text-orange-600" />
          {language === "th" ? "ที่พักที่เพิ่งดูล่าสุด" : "Recently Viewed"}
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {language === "th" ? "รายการที่คุณเปิดดูล่าสุดเพื่อเปรียบเทียบและตัดสินใจได้เร็วขึ้น" : "Stays you viewed recently"}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <AccommodationCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
