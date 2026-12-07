import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeCompletenessScore } from "@/lib/completeness";
import { AccommodationCardItem } from "@/components/AccommodationCard";
import { HomeClientView } from "@/components/HomeClientView";

async function HomeContent() {
  await connection();
  const [categories, allRaw, providers] = await Promise.all([
    prisma.accommodationCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.accommodation.findMany({
      where: { deletedAt: null, verificationStatus: { in: ["VERIFIED", "PENDING_REVIEW"] } },
      include: {
        type: true,
        address: true,
        coordinate: true,
        images: { orderBy: { sortOrder: "asc" }, take: 2 },
        prices: { orderBy: { amount: "asc" }, take: 1 },
        amenities: true,
        reviews: { select: { rating: true } },
      },
      take: 80,
    }),
    prisma.accommodationProvider.findMany({
      orderBy: { connectionStatus: "asc" },
    }),
  ]);

  // Sort by Completeness Score FIRST (Price + Location + Photo at the very top!)
  allRaw.sort((a, b) => computeCompletenessScore(b) - computeCompletenessScore(a));

  const featured: AccommodationCardItem[] = allRaw.slice(0, 6).map((item) => ({
    id: item.id,
    slug: item.slug,
    title: item.title,
    titleEn: item.titleEn,
    isDemo: item.isDemo,
    sourceType: item.sourceType,
    verificationStatus: item.verificationStatus,
    availabilityStatus: item.availabilityStatus,
    lastSyncedAt: item.lastSyncedAt?.toISOString() ?? null,
    type: item.type,
    address: item.address,
    coordinate: item.coordinate,
    images: item.images,
    primaryPrice: item.prices[0] ?? null,
    avgRating:
      item.reviews.length > 0
        ? Number((item.reviews.reduce((a, r) => a + r.rating, 0) / item.reviews.length).toFixed(1))
        : null,
    reviewCount: item.reviews.length,
  }));

  return <HomeClientView categories={categories} featured={featured} providers={providers} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-zinc-500">กำลังโหลด WAVYLOKA...</div>}>
      <HomeContent />
    </Suspense>
  );
}
