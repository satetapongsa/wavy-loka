import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateStraightLineDistanceMeters, getBoundingBox } from "@/lib/geo";
import { getCurrentSession } from "@/lib/auth";
import { computeCompletenessScore } from "@/lib/completeness";
import { geocodeLocal, geocodeRemote, type GeocodePlace } from "@/lib/geocode";
import { isStopword, tokenClause, tokenizeQuery } from "@/lib/search-query";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const idsParam = sp.get("ids")?.trim() || "";
    const q = sp.get("q")?.trim() || "";
    const category = sp.get("category")?.trim() || "";
    const type = sp.get("type")?.trim() || "";
    const province = sp.get("province")?.trim() || "";
    const district = sp.get("district")?.trim() || "";
    const periodType = sp.get("periodType")?.trim() || ""; // DAILY | WEEKLY | MONTHLY | YEARLY
    const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined;
    const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
    const minBedrooms = sp.get("bedrooms") ? Number(sp.get("bedrooms")) : undefined;
    const minBathrooms = sp.get("bathrooms") ? Number(sp.get("bathrooms")) : undefined;
    const minArea = sp.get("minArea") ? Number(sp.get("minArea")) : undefined;
    const maxGuests = sp.get("guests") ? Number(sp.get("guests")) : undefined;
    const maxContract = sp.get("maxContract") ? Number(sp.get("maxContract")) : undefined;
    const maxDeposit = sp.get("maxDeposit") ? Number(sp.get("maxDeposit")) : undefined;

    let lat = sp.get("lat") ? Number(sp.get("lat")) : undefined;
    let lng = sp.get("lng") ? Number(sp.get("lng")) : undefined;
    let radiusMeters = sp.get("radius") ? Number(sp.get("radius")) : undefined;
    let resolvedLocation: { label: string; latitude: number; longitude: number; source: string } | null = null;

    // Split the query into words. Words that name a known area or station become a
    // location filter; the rest must each match the listing text (AND).
    const textTokens: string[] = [];
    const locationTokens: string[] = [];
    if (q) {
      const tokens = tokenizeQuery(q);
      const hasExplicitCoords = lat !== undefined && lng !== undefined;
      for (const tok of tokens) {
        if (!hasExplicitCoords && !resolvedLocation && tok.length >= 3) {
          const local = await geocodeLocal(tok);
          if (local.length > 0) {
            lat = local[0].latitude;
            lng = local[0].longitude;
            radiusMeters = radiusMeters || 3000;
            resolvedLocation = { label: local[0].label, latitude: lat, longitude: lng, source: local[0].source };
            locationTokens.push(tok);
            continue;
          }
        }
        if (!isStopword(tok)) textTokens.push(tok);
      }
    }
    const remoteFallback = async (): Promise<GeocodePlace | null> => {
      if (!q || (lat !== undefined && lng !== undefined)) return null;
      const matches = await geocodeRemote(q);
      return matches[0] ?? null;
    };

    const sort = sp.get("sort") || "popularity"; // price_asc | price_desc | distance_asc | rating_desc | newest | popularity
    const includeDemo = sp.get("includeDemo") !== "false";
    const verifiedOnly = sp.get("verifiedOnly") === "true";
    const readyToMoveIn = sp.get("readyToMoveIn") === "true";
    const waterIncluded = sp.get("waterIncluded") === "true";
    const electricityIncluded = sp.get("electricityIncluded") === "true";
    const hasRealPhoto = sp.get("hasRealPhoto") === "true";

    const page = Math.max(1, Number(sp.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(sp.get("limit") || 20)));

    const amenityFlags = [
      "furnished",
      "airCon",
      "waterHeater",
      "wifi",
      "parking",
      "elevator",
      "fitness",
      "pool",
      "security",
      "cctv",
      "petFriendly",
      "smokingAllowed",
      "kitchen",
      "washingMachine",
      "balcony",
    ] as const;

    const amenityWhere: Record<string, boolean> = {};
    for (const flag of amenityFlags) {
      if (sp.get(flag) === "true") {
        amenityWhere[flag] = true;
      }
    }

    const buildWhere = (useBox: boolean) => {
      const bbox =
        useBox && lat !== undefined && lng !== undefined && radiusMeters && Number.isFinite(lat) && Number.isFinite(lng)
          ? getBoundingBox({ latitude: lat, longitude: lng }, radiusMeters)
          : null;
      const and: Record<string, unknown>[] = textTokens.map(tokenClause);
      if (bbox) {
        const boxClause = {
          coordinate: {
            latitude: { gte: bbox.minLat, lte: bbox.maxLat },
            longitude: { gte: bbox.minLng, lte: bbox.maxLng },
          },
        };
        // Location words also match listing text, so a listing that names the area still shows up.
        const textMatch = locationTokens.map(tokenClause);
        and.push({ OR: [boxClause, ...textMatch] });
      }
      return and;
    };
    const baseAnd = buildWhere(true);

    // Build Prisma where filter
    const where: Record<string, unknown> = {
      deletedAt: null,
      ...(idsParam ? { id: { in: idsParam.split(",").filter(Boolean).slice(0, 20) } } : {}),
      ...(includeDemo ? {} : { isDemo: false }),
      ...(verifiedOnly ? { verificationStatus: "VERIFIED" } : { verificationStatus: { in: ["VERIFIED", "PENDING_REVIEW"] } }),
      ...(readyToMoveIn ? { readyToMoveIn: true } : {}),
      ...(waterIncluded ? { waterIncluded: true } : {}),
      ...(electricityIncluded ? { electricityIncluded: true } : {}),
      ...(minBedrooms ? { bedrooms: { gte: minBedrooms } } : {}),
      ...(minBathrooms ? { bathrooms: { gte: minBathrooms } } : {}),
      ...(minArea ? { areaSqm: { gte: minArea } } : {}),
      ...(maxGuests ? { maxGuests: { gte: maxGuests } } : {}),
      ...(maxContract ? { minContractMonths: { lte: maxContract } } : {}),
      ...(maxDeposit ? { depositMonths: { lte: maxDeposit } } : {}),
      ...(type ? { type: { slug: type } } : {}),
      ...(category ? { categories: { some: { category: { slug: category } } } } : {}),
      ...(Object.keys(amenityWhere).length > 0 ? { amenities: amenityWhere } : {}),
      ...(hasRealPhoto ? { images: { some: { isRealPhoto: true } } } : {}),
      ...(baseAnd.length > 0 ? { AND: baseAnd } : {}),
    };

    if (province || district) {
      where.address = {
        ...(province ? { province: { contains: province } } : {}),
        ...(district ? { district: { contains: district } } : {}),
      };
    }

    if (minPrice !== undefined || maxPrice !== undefined || periodType) {
      where.prices = {
        some: {
          ...(periodType ? { periodType } : {}),
          ...(minPrice !== undefined || maxPrice !== undefined
            ? {
                amount: {
                  ...(minPrice !== undefined ? { gte: minPrice } : {}),
                  ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
                },
              }
            : {}),
        },
      };
    }

    const include = {
          type: true,
          address: true,
          coordinate: true,
          amenities: true,
          images: { orderBy: { sortOrder: "asc" as const }, take: 4 },
          prices: { orderBy: { amount: "asc" as const } },
          primaryProvider: { select: { code: true, name: true } },
          sourceRecords: {
            include: { provider: { select: { code: true, name: true } } },
          },
          categories: { include: { category: true } },
          reviews: { select: { rating: true } },
        };
    const [firstItems, stations] = await Promise.all([
      prisma.accommodation.findMany({ where, include, take: 250 }),
      prisma.transitStation.findMany({
        include: { line: { select: { code: true, nameTh: true, colorHex: true } } },
      }),
    ]);

    let items = firstItems;
    // Nothing matched the text: the words may be a place name. Ask the map service once.
    if (items.length === 0 && textTokens.length > 0) {
      const place = await remoteFallback();
      if (place) {
        lat = place.latitude;
        lng = place.longitude;
        radiusMeters = radiusMeters || 5000;
        resolvedLocation = { label: place.label, latitude: lat, longitude: lng, source: place.source };
        locationTokens.push(...textTokens.splice(0));
        where.AND = buildWhere(true);
        items = await prisma.accommodation.findMany({ where, include, take: 250 });
      }
    }

    let enriched = items.map((item) => {
      const distanceMeters =
        lat !== undefined && lng !== undefined && item.coordinate
          ? calculateStraightLineDistanceMeters({ latitude: lat, longitude: lng }, item.coordinate)
          : null;

      let nearestStation: { nameTh: string; lineNameTh: string; colorHex: string; distanceMeters: number } | null = null;
      if (item.coordinate && stations.length > 0) {
        let bestDist = Infinity;
        for (const st of stations) {
          const d = calculateStraightLineDistanceMeters(item.coordinate, st);
          if (d < bestDist) {
            bestDist = d;
            nearestStation = {
              nameTh: st.nameTh,
              lineNameTh: st.line.nameTh,
              colorHex: st.line.colorHex,
              distanceMeters: d,
            };
          }
        }
      }

      const avgRating =
        item.reviews.length > 0
          ? Number((item.reviews.reduce((a, r) => a + r.rating, 0) / item.reviews.length).toFixed(1))
          : null;

      const primaryPrice =
        item.prices.find((p) => !periodType || p.periodType === periodType) ?? item.prices[0] ?? null;

      return {
        ...item,
        distanceMeters,
        nearestStation,
        avgRating,
        reviewCount: item.reviews.length,
        primaryPrice,
      };
    });

    // Exact radius filter
    if (radiusMeters && lat !== undefined && lng !== undefined) {
      enriched = enriched.filter((item) => item.distanceMeters !== null && item.distanceMeters <= radiusMeters);
    }

    // Sorting
    enriched.sort((a, b) => {
      switch (sort) {
        case "price_asc": {
          const pa = a.primaryPrice?.amount ?? Number.MAX_SAFE_INTEGER;
          const pb = b.primaryPrice?.amount ?? Number.MAX_SAFE_INTEGER;
          return pa - pb;
        }
        case "price_desc": {
          const pa = a.primaryPrice?.amount ?? -1;
          const pb = b.primaryPrice?.amount ?? -1;
          return pb - pa;
        }
        case "distance_asc": {
          const da = a.distanceMeters ?? Number.MAX_SAFE_INTEGER;
          const db = b.distanceMeters ?? Number.MAX_SAFE_INTEGER;
          return da - db;
        }
        case "rating_desc": {
          return (b.avgRating ?? -1) - (a.avgRating ?? -1);
        }
        case "newest": {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        default: {
          return computeCompletenessScore(b) - computeCompletenessScore(a);
        }
      }
    });

    const total = enriched.length;
    const paginated = enriched.slice((page - 1) * limit, page * limit);

    // Record search history for logged-in user (non-blocking)
    const session = await getCurrentSession();
    if (session && (q || category || province || (lat && lng))) {
      prisma.searchHistory
        .create({
          data: {
            userId: session.userId,
            queryText: q || null,
            filtersJson: JSON.stringify({ category, type, province, district, minPrice, maxPrice }),
            latitude: lat ?? null,
            longitude: lng ?? null,
            resultCount: total,
          },
        })
        .catch(() => {});
    }

    return NextResponse.json({
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      resolvedLocation,
      radiusMeters: radiusMeters ?? null,
      results: paginated,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to search accommodations" },
      { status: 500 }
    );
  }
}
