"use client";

import Link from "next/link";
import { Heart, GitCompare, MapPin, Navigation, TrainFront, Star, Building2, CheckCircle2, AlertTriangle } from "lucide-react";
import { useApp } from "./AppProvider";
import { formatTHB, PERIOD_LABELS, SOURCE_TYPE_LABELS, UI_TEXT } from "@/lib/i18n";
import { formatDistance } from "@/lib/geo";

export interface AccommodationCardItem {
  id: string;
  slug: string;
  title: string;
  titleEn?: string | null;
  isDemo: boolean;
  sourceType: string;
  verificationStatus: string;
  availabilityStatus: string;
  lastSyncedAt?: string | null;
  type: { nameTh: string; nameEn: string };
  address?: { district: string; province: string; nearbyLandmark?: string | null } | null;
  coordinate?: { latitude: number; longitude: number } | null;
  images: Array<{ url: string; caption?: string | null }>;
  primaryPrice?: { amount: number; periodType: string; sourceLabel: string } | null;
  amenities?: Record<string, boolean | string> | null;
  distanceMeters?: number | null;
  nearestStation?: { nameTh: string; lineNameTh: string; colorHex: string; distanceMeters: number } | null;
  avgRating?: number | null;
  reviewCount?: number;
}

export function AccommodationCard({ item }: { item: AccommodationCardItem }) {
  const { language, compareIds, toggleCompare, favoriteIds, toggleFavorite } = useApp();
  const t = UI_TEXT[language];
  const isFav = favoriteIds.includes(item.id);
  const isCompare = compareIds.includes(item.id);
  const coverImage = item.images?.[0]?.url;

  const sourceLabel = SOURCE_TYPE_LABELS[item.sourceType]?.[language] || item.sourceType;
  const periodLabel = item.primaryPrice ? PERIOD_LABELS[item.primaryPrice.periodType]?.[language] || "" : "";
  const displayTitle = language === "en" && item.titleEn ? item.titleEn : item.title;
  const displayType = language === "en" ? item.type.nameEn : item.type.nameTh;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-orange-500">
      {/* Image or Honest Placeholder */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-800">
        {coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverImage}
            alt={displayTitle}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500">
            <Building2 className="h-10 w-10 mb-1.5 opacity-60" />
            <span className="text-xs font-medium">{t.noPhoto}</span>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-zinc-900/80 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
            {displayType}
          </span>
          {item.isDemo ? (
            <span className="flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <AlertTriangle className="h-3 w-3" />
              {sourceLabel}
            </span>
          ) : (
            <span className="flex items-center gap-1 rounded-full bg-orange-600/95 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              <CheckCircle2 className="h-3 w-3" />
              {sourceLabel}
            </span>
          )}
        </div>

        {/* Favorite & Compare Quick Buttons */}
        <div className="absolute right-3 top-3 flex gap-1.5">
          <button
            type="button"
            onClick={() => toggleFavorite(item.id)}
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur transition ${
              isFav ? "bg-rose-500 text-white" : "bg-white/90 text-zinc-700 hover:bg-white dark:bg-zinc-800/90 dark:text-zinc-200"
            }`}
            title="บันทึกรายการโปรด"
          >
            <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(item.id)}
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur transition ${
              isCompare ? "bg-orange-600 text-white" : "bg-white/90 text-zinc-700 hover:bg-white dark:bg-zinc-800/90 dark:text-zinc-200"
            }`}
            title="เพิ่มเข้าตารางเปรียบเทียบ"
          >
            <GitCompare className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/accommodation/${item.slug}`} className="font-bold text-zinc-900 hover:text-orange-600 dark:text-zinc-100 dark:hover:text-orange-400 line-clamp-2">
            {displayTitle}
          </Link>
          {item.avgRating !== null && item.avgRating !== undefined && (
            <div className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {item.avgRating}
            </div>
          )}
        </div>

        {item.address && (
          <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-500" />
            <span className="truncate">
              {item.address.district}, {item.address.province}
            </span>
          </p>
        )}

        {/* Distance & Nearest Transit */}
        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
          {item.distanceMeters !== null && item.distanceMeters !== undefined && (
            <span className="rounded-md bg-orange-50 px-2 py-0.5 font-medium text-orange-800 dark:bg-orange-950/50 dark:text-orange-300">
              {language === "th" ? "ห่าง" : "Dist."} {formatDistance(item.distanceMeters, language)}
            </span>
          )}
          {item.nearestStation && (
            <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <TrainFront className="h-3 w-3" style={{ color: item.nearestStation.colorHex }} />
              {item.nearestStation.nameTh} ({formatDistance(item.nearestStation.distanceMeters, language)})
            </span>
          )}
        </div>

        {/* Price & Attribution */}
        <div className="mt-auto pt-4">
          <div className="border-t border-zinc-100 pt-3 flex items-end justify-between gap-2 dark:border-zinc-800">
            <div>
              {item.primaryPrice ? (
                <>
                  <span className="text-lg font-extrabold text-orange-600 dark:text-orange-400">
                    {formatTHB(item.primaryPrice.amount, language)}
                  </span>
                  <span className="ml-1 text-xs text-zinc-500 dark:text-zinc-400">{periodLabel}</span>
                  <p className="text-[10px] text-zinc-400">{item.primaryPrice.sourceLabel}</p>
                </>
              ) : (
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{t.noPrice}</p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {item.coordinate && (
                <Link
                  href={`/routes?destLat=${item.coordinate.latitude}&destLng=${item.coordinate.longitude}&destName=${encodeURIComponent(displayTitle)}&accId=${item.id}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  title="ดูเส้นทางเดินทาง"
                >
                  <Navigation className="h-4 w-4" />
                </Link>
              )}
              <Link
                href={`/accommodation/${item.slug}`}
                className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600 dark:bg-orange-600 dark:hover:bg-orange-700"
              >
                {t.viewDetail}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
