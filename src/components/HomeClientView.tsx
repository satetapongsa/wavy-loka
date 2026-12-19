"use client";

import Link from "next/link";
import { useApp } from "./AppProvider";
import { UI_TEXT } from "@/lib/i18n";
import { SmartSearchBar } from "./SmartSearchBar";
import { AccommodationCard, AccommodationCardItem } from "./AccommodationCard";
import { HomeRecommendations } from "./HomeRecommendations";
import { RecentlyViewedSection } from "./RecentlyViewedSection";
import { MapPin, TrainFront, ShieldCheck, Database, ArrowRight } from "lucide-react";

interface CategoryItem {
  id: string;
  slug: string;
  nameTh: string;
  nameEn: string;
}

interface ProviderItem {
  id: string;
  name: string;
  connectionStatus: string;
}

const QUICK_SEARCHES = [
  { label: "คอนโด", q: "คอนโด" },
  { label: "หอพัก ห้วยขวาง", q: "หอพัก ห้วยขวาง" },
  { label: "แถวอโศก", q: "อโศก" },
  { label: "ใกล้ BTS", q: "BTS" },
  { label: "โรงแรม", q: "โรงแรม" },
  { label: "เชียงใหม่", q: "เชียงใหม่" },
];

export function HomeClientView({
  categories,
  featured,
  providers,
}: {
  categories: CategoryItem[];
  featured: AccommodationCardItem[];
  providers: ProviderItem[];
}) {
  const { language } = useApp();
  const t = UI_TEXT[language];
  const connectedCount = providers.filter((p) => p.connectionStatus === "CONNECTED").length;

  return (
    <div className="space-y-14 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden bg-zinc-950 px-4 pb-20 pt-16 text-white sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
        <div aria-hidden className="pointer-events-none absolute inset-0 hero-glow" />
        <div className="relative mx-auto max-w-5xl space-y-7 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-orange-200">
            <ShieldCheck className="h-4 w-4 text-orange-400" />
            {t.heroBadge}
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-6xl">{t.heroTitle}</h1>

          <p className="mx-auto max-w-2xl text-sm text-zinc-300 sm:text-base">{t.heroSubtitle}</p>

          <div className="pt-2">
            <SmartSearchBar />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
            <span className="text-zinc-400">ลองค้นหา:</span>
            {QUICK_SEARCHES.map((item) => (
              <Link
                key={item.q}
                href={`/search?q=${encodeURIComponent(item.q)}`}
                className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 font-medium text-zinc-100 transition hover:border-orange-400 hover:bg-orange-500/20"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs">
            <Link href="/nearby" className="hero-link">
              <MapPin className="h-3.5 w-3.5 text-orange-400" />
              {t.navNearby}
            </Link>
            <Link href="/transit" className="hero-link">
              <TrainFront className="h-3.5 w-3.5 text-orange-400" />
              {t.navTransit}
            </Link>
            <Link href="/routes" className="hero-link">
              {t.navRoutes}
            </Link>
          </div>
        </div>
      </section>

      {/* 23 Category Navigation */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              {t.categoriesTitle} ({categories.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.categoriesSubtitle}</p>
          </div>
          <Link href="/search" className="text-sm font-semibold text-orange-600 hover:underline flex items-center gap-1 dark:text-orange-400">
            {t.viewAll} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/search?category=${cat.slug}`}
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 shadow-xs transition hover:border-orange-500 hover:bg-orange-50 hover:text-orange-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-orange-500 dark:hover:bg-orange-950/30"
            >
              {language === "en" ? cat.nameEn : cat.nameTh}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / Complete Listings FIRST (Price + Location + Photo) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{t.featuredTitle}</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.featuredSubtitle}</p>
          </div>
          <Link href="/search" className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600 hover:underline dark:text-orange-400">
            {t.viewAll} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((item) => (
            <AccommodationCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* Recently Viewed (Shown when user has viewed stays) */}
      <RecentlyViewedSection />

      {/* Smart Recommendations */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{t.recommendedTitle}</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.recommendedSubtitle}</p>
        </div>
        <HomeRecommendations />
      </section>

      {/* Multi-Source Data Integrity Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-zinc-900 dark:text-zinc-100">
                  สถานะการเชื่อมต่อแหล่งข้อมูล ({connectedCount}/{providers.length} Providers)
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  WAVYLOKA เชื่อมต่อเฉพาะ API และ Open Data ที่ได้รับอนุญาต ไม่สร้างราคาหรือรีวิวปลอม
                </p>
              </div>
            </div>
            <Link
              href="/admin/providers"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              ตรวจสอบสถานะผู้ให้บริการข้อมูล <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {providers.map((p) => (
              <span
                key={p.id}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                  p.connectionStatus === "CONNECTED"
                    ? "bg-orange-50 text-orange-800 border border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900"
                    : "bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    p.connectionStatus === "CONNECTED" ? "bg-orange-500" : "bg-zinc-400"
                  }`}
                />
                {p.name}: {p.connectionStatus === "CONNECTED" ? "เชื่อมต่อแล้ว" : "ยังไม่ได้ตั้งค่า API Key"}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
