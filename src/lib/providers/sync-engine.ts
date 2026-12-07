import crypto from "crypto";
import { prisma } from "../prisma";
import { OpenStreetMapProvider } from "./osm-provider";
import { WikimediaHotelsProvider } from "./wikimedia-provider";
import {
  AgodaProvider,
  AirbnbProvider,
  BookingProvider,
  ExpediaProvider,
  LocalRentalProvider,
  OwnerListingProvider,
  RealEstateProvider,
  TravelokaProvider,
} from "./partner-providers";
import { ProviderAdapter } from "./types";
import { detectDuplicateAccommodation } from "./duplicate-detector";
import { evaluateAlertsForNewAccommodation } from "../alerts";

const ADAPTERS: ProviderAdapter[] = [
  new OpenStreetMapProvider(),
  new WikimediaHotelsProvider(),
  new OwnerListingProvider(),
  new AgodaProvider(),
  new BookingProvider(),
  new ExpediaProvider(),
  new AirbnbProvider(),
  new TravelokaProvider(),
  new RealEstateProvider(),
  new LocalRentalProvider(),
];

export function getProviderAdapter(code: string): ProviderAdapter | undefined {
  return ADAPTERS.find((a) => a.code === code);
}

function makeSlug(title: string, suffix: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 48);
  const cleanSuffix = suffix.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  return `${base || "stay"}-${cleanSuffix}`;
}

export async function runProviderSync(
  providerCode: string,
  syncType: "MANUAL" | "SCHEDULED" = "MANUAL",
  options?: { province?: string; limit?: number }
) {
  const provider = await prisma.accommodationProvider.findUnique({ where: { code: providerCode } });
  if (!provider) {
    throw new Error(`Provider not found: ${providerCode}`);
  }

  if (!provider.isEnabled) {
    return { status: "DISABLED", message: `Provider ${provider.name} is disabled by admin.` };
  }

  const adapter = getProviderAdapter(providerCode);
  if (!adapter) {
    throw new Error(`No adapter registered for: ${providerCode}`);
  }

  const log = await prisma.providerSyncLog.create({
    data: {
      providerId: provider.id,
      syncType,
      status: "RUNNING",
    },
  });

  const fetchResult = await adapter.fetchAccommodations(options);

  if (fetchResult.status === "SKIPPED_NO_CREDENTIALS") {
    await prisma.providerSyncLog.update({
      where: { id: log.id },
      data: {
        status: "SKIPPED_NO_CREDENTIALS",
        errorMessage: fetchResult.errorMessage,
        finishedAt: new Date(),
      },
    });
    await prisma.accommodationProvider.update({
      where: { id: provider.id },
      data: { connectionStatus: "NOT_CONFIGURED" },
    });
    return { status: "SKIPPED_NO_CREDENTIALS", message: fetchResult.errorMessage, logId: log.id };
  }

  if (fetchResult.status === "FAILED") {
    await prisma.providerSyncLog.update({
      where: { id: log.id },
      data: {
        status: "FAILED",
        errorMessage: fetchResult.errorMessage,
        finishedAt: new Date(),
      },
    });
    await prisma.accommodationProvider.update({
      where: { id: provider.id },
      data: { connectionStatus: "ERROR" },
    });
    return { status: "FAILED", message: fetchResult.errorMessage, logId: log.id };
  }

  let created = 0;
  let updated = 0;
  let duplicatesFound = 0;

  // Load existing non-demo candidates for duplicate detection
  const existingCoords = await prisma.accommodation.findMany({
    where: { deletedAt: null, isDemo: false },
    select: {
      id: true,
      title: true,
      coordinate: { select: { latitude: true, longitude: true } },
      address: { select: { fullAddress: true } },
    },
  });

  const candidates = existingCoords
    .filter((c) => c.coordinate)
    .map((c) => ({
      id: c.id,
      title: c.title,
      latitude: c.coordinate!.latitude,
      longitude: c.coordinate!.longitude,
      fullAddress: c.address?.fullAddress,
    }));

  const allTypes = await prisma.accommodationType.findMany();
  const typeBySlug = new Map(allTypes.map((t) => [t.slug, t.id]));
  const allCategories = await prisma.accommodationCategory.findMany();
  const catBySlug = new Map(allCategories.map((c) => [c.slug, c.id]));

  for (const rec of fetchResult.records) {
    const rawJson = JSON.stringify(rec.rawPayload);
    const checksum = crypto.createHash("sha256").update(rawJson).digest("hex");

    await prisma.providerRawRecord.upsert({
      where: { providerId_externalId: { providerId: provider.id, externalId: rec.externalId } },
      update: { rawPayloadJson: rawJson, checksum, fetchedAt: new Date() },
      create: { providerId: provider.id, externalId: rec.externalId, rawPayloadJson: rawJson, checksum },
    });

    const existingSource = await prisma.accommodationSourceRecord.findUnique({
      where: { providerId_externalId: { providerId: provider.id, externalId: rec.externalId } },
    });

    if (existingSource) {
      await prisma.accommodation.update({
        where: { id: existingSource.accommodationId },
        data: { lastSyncedAt: new Date(), dataFreshness: "LIVE" },
      });
      await prisma.accommodationSourceRecord.update({
        where: { id: existingSource.id },
        data: { lastSyncedAt: new Date(), externalUrl: rec.externalUrl, sourceTitle: rec.title },
      });
      updated++;
      continue;
    }

    // Check for duplicate across other providers
    const dupMatch = detectDuplicateAccommodation(
      {
        title: rec.title,
        latitude: rec.latitude,
        longitude: rec.longitude,
        fullAddress: rec.fullAddress,
      },
      candidates
    );

    if (dupMatch) {
      await prisma.accommodationSourceRecord.create({
        data: {
          accommodationId: dupMatch.matchedId,
          providerId: provider.id,
          externalId: rec.externalId,
          externalUrl: rec.externalUrl,
          sourceTitle: rec.title,
          matchConfidence: dupMatch.confidence,
          matchReason: dupMatch.reason,
        },
      });
      if (rec.priceAmount !== null && rec.priceAmount !== undefined) {
        await prisma.accommodationPrice.create({
          data: {
            accommodationId: dupMatch.matchedId,
            providerId: provider.id,
            periodType: rec.pricePeriod || "DAILY",
            amount: rec.priceAmount,
            currency: rec.currency || "THB",
            sourceLabel: rec.sourceLabel,
            sourceUrl: rec.externalUrl,
            isDemo: false,
          },
        });
      }
      duplicatesFound++;
      continue;
    }

    const typeId = typeBySlug.get(rec.typeSlug) || typeBySlug.get("hotel") || allTypes[0]?.id;
    if (!typeId) continue;

    const slug = makeSlug(rec.title, rec.externalId);
    const createdAcc = await prisma.accommodation.create({
      data: {
        slug,
        title: rec.title,
        titleEn: rec.titleEn,
        description: rec.description,
        typeId,
        isDemo: false,
        sourceType: providerCode === "osm" ? "OPEN_DATA_OSM" : "OFFICIAL_API",
        dataFreshness: "LIVE",
        verificationStatus: "VERIFIED",
        availabilityStatus: "UNCONFIRMED_EXTERNAL",
        primarySourceUrl: rec.externalUrl,
        primaryProviderId: provider.id,
        lastSyncedAt: new Date(),
        address: {
          create: {
            fullAddress: rec.fullAddress,
            subdistrict: rec.subdistrict,
            district: rec.district,
            province: rec.province,
            postalCode: rec.postalCode,
            nearbyLandmark: rec.nearbyLandmark,
          },
        },
        coordinate: {
          create: {
            latitude: rec.latitude,
            longitude: rec.longitude,
          },
        },
        amenities: {
          create: {
            wifi: rec.amenities?.wifi ?? false,
            airCon: rec.amenities?.airCon ?? false,
            parking: rec.amenities?.parking ?? false,
            pool: rec.amenities?.pool ?? false,
            fitness: rec.amenities?.fitness ?? false,
            elevator: rec.amenities?.elevator ?? false,
            petFriendly: rec.amenities?.petFriendly ?? false,
            kitchen: rec.amenities?.kitchen ?? false,
          },
        },
        sourceRecords: {
          create: {
            providerId: provider.id,
            externalId: rec.externalId,
            externalUrl: rec.externalUrl,
            sourceTitle: rec.title,
            matchConfidence: 1.0,
            matchReason: "Primary sync record",
          },
        },
      },
    });

    if (rec.imageUrls && rec.imageUrls.length > 0) {
      for (let i = 0; i < rec.imageUrls.length; i++) {
        await prisma.accommodationImage.create({
          data: {
            accommodationId: createdAcc.id,
            url: rec.imageUrls[i],
            isCover: i === 0,
            isRealPhoto: true,
            licenseInfo: rec.sourceLabel,
            sortOrder: i,
          },
        });
      }
    }

    if (rec.priceAmount !== null && rec.priceAmount !== undefined) {
      await prisma.accommodationPrice.create({
        data: {
          accommodationId: createdAcc.id,
          providerId: provider.id,
          periodType: rec.pricePeriod || "DAILY",
          amount: rec.priceAmount,
          currency: rec.currency || "THB",
          sourceLabel: rec.sourceLabel,
          sourceUrl: rec.externalUrl,
          isDemo: false,
        },
      });
    }

    for (const cSlug of rec.categorySlugs) {
      const catId = catBySlug.get(cSlug);
      if (catId) {
        await prisma.accommodationCategoryMapping.create({
          data: { accommodationId: createdAcc.id, categoryId: catId },
        });
      }
    }

    candidates.push({
      id: createdAcc.id,
      title: createdAcc.title,
      latitude: rec.latitude,
      longitude: rec.longitude,
      fullAddress: rec.fullAddress,
    });
    evaluateAlertsForNewAccommodation({
      id: createdAcc.id,
      slug: createdAcc.slug,
      title: createdAcc.title,
      province: rec.province,
      district: rec.district,
      priceAmount: rec.priceAmount,
    }).catch(() => {});
    created++;
  }

  await prisma.providerSyncLog.update({
    where: { id: log.id },
    data: {
      status: "SUCCESS",
      recordsFetched: fetchResult.records.length,
      recordsCreated: created,
      recordsUpdated: updated,
      duplicatesFound,
      finishedAt: new Date(),
    },
  });

  await prisma.accommodationProvider.update({
    where: { id: provider.id },
    data: { connectionStatus: "CONNECTED", lastSuccessfulSync: new Date() },
  });

  return {
    status: "SUCCESS",
    recordsFetched: fetchResult.records.length,
    recordsCreated: created,
    recordsUpdated: updated,
    duplicatesFound,
    logId: log.id,
  };
}
