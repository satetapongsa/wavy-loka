import { prisma } from "./prisma";
import { calculateStraightLineDistanceMeters } from "./geo";

export interface RecommendationQuery {
  budgetMax?: number;
  periodType?: "DAILY" | "MONTHLY";
  targetLat?: number;
  targetLng?: number;
  maxCommuteMinutes?: number;
  categorySlug?: string;
  includeDemo?: boolean;
  limit?: number;
}

export async function getSmartRecommendations(query: RecommendationQuery) {
  const limit = Math.min(query.limit ?? 6, 20);
  const includeDemo = query.includeDemo ?? true;

  const accommodations = await prisma.accommodation.findMany({
    where: {
      deletedAt: null,
      verificationStatus: "VERIFIED",
      ...(includeDemo ? {} : { isDemo: false }),
      ...(query.categorySlug
        ? {
            categories: {
              some: { category: { slug: query.categorySlug } },
            },
          }
        : {}),
    },
    include: {
      type: true,
      address: true,
      coordinate: true,
      prices: { orderBy: { amount: "asc" } },
      images: { orderBy: { sortOrder: "asc" }, take: 3 },
      amenities: true,
      reviews: { select: { rating: true } },
    },
    take: 80,
  });

  const stations = await prisma.transitStation.findMany({
    include: { line: true },
  });

  const scored = accommodations.map((acc) => {
    let score = 0;
    const reasons: string[] = [];

    const primaryPrice =
      acc.prices.find((p) => !query.periodType || p.periodType === query.periodType) ?? acc.prices[0];

    if (query.budgetMax && primaryPrice) {
      if (primaryPrice.amount <= query.budgetMax) {
        score += 35;
        reasons.push(`อยู่ในงบประมาณ (${primaryPrice.amount.toLocaleString()} บาท)`);
      } else if (primaryPrice.amount <= query.budgetMax * 1.15) {
        score += 10;
      } else {
        score -= 25;
      }
    }

    let distanceMeters: number | null = null;
    let estimatedCommuteMinutes: number | null = null;

    if (query.targetLat !== undefined && query.targetLng !== undefined && acc.coordinate) {
      distanceMeters = calculateStraightLineDistanceMeters(
        { latitude: query.targetLat, longitude: query.targetLng },
        { latitude: acc.coordinate.latitude, longitude: acc.coordinate.longitude }
      );
      // Conservative urban speed estimate (~250m/min including walk/wait) unless user runs full route planner
      estimatedCommuteMinutes = Math.max(3, Math.round(distanceMeters / 250));
      if (!query.maxCommuteMinutes || estimatedCommuteMinutes <= query.maxCommuteMinutes) {
        score += 30;
        reasons.push(`ระยะห่างประมาณ ${(distanceMeters / 1000).toFixed(1)} กม. (ประมาณ ${estimatedCommuteMinutes} นาที)`);
      } else {
        score -= 15;
      }
    }

    let nearestStation: { nameTh: string; lineNameTh: string; distanceMeters: number } | null = null;
    if (acc.coordinate && stations.length > 0) {
      let bestDist = Infinity;
      for (const st of stations) {
        const d = calculateStraightLineDistanceMeters(acc.coordinate, st);
        if (d < bestDist) {
          bestDist = d;
          nearestStation = { nameTh: st.nameTh, lineNameTh: st.line.nameTh, distanceMeters: d };
        }
      }
      if (nearestStation && nearestStation.distanceMeters <= 1000) {
        score += 20;
        reasons.push(`ใกล้ ${nearestStation.nameTh} (${nearestStation.distanceMeters} ม.)`);
      }
    }

    if (!acc.isDemo) {
      score += 10; // Prefer live / verified real listings over demo samples
    }

    if (acc.reviews.length > 0) {
      const avg = acc.reviews.reduce((a, r) => a + r.rating, 0) / acc.reviews.length;
      score += avg * 3;
      reasons.push(`คะแนนรีวิวจากผู้ใช้จริง ${avg.toFixed(1)}/5`);
    }

    if (reasons.length === 0) {
      reasons.push(acc.isDemo ? "ข้อมูลตัวอย่างสำหรับทดสอบระบบ" : "ข้อมูลที่พักที่ตรวจสอบแหล่งที่มาแล้ว");
    }

    return {
      accommodation: acc,
      score,
      distanceMeters,
      estimatedCommuteMinutes,
      nearestStation,
      reasons,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
