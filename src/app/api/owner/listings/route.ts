import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { evaluateAlertsForNewAccommodation } from "@/lib/alerts";

const listingSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  typeSlug: z.string(),
  categorySlugs: z.array(z.string()).default([]),
  periodType: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
  priceAmount: z.number().positive(),
  bedrooms: z.number().int().min(0).optional(),
  bathrooms: z.number().int().min(0).optional(),
  areaSqm: z.number().positive().optional(),
  maxGuests: z.number().int().min(1).optional(),
  minContractMonths: z.number().int().min(0).optional(),
  depositMonths: z.number().min(0).optional(),
  waterIncluded: z.boolean().optional(),
  electricityIncluded: z.boolean().optional(),
  fullAddress: z.string().min(5),
  district: z.string().min(2),
  province: z.string().min(2),
  subdistrict: z.string().optional(),
  postalCode: z.string().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  amenities: z.record(z.string(), z.boolean()).optional(),
  imageUrl: z.string().optional().or(z.literal("")),
  imageUrls: z.array(z.string()).optional(),
});

async function ensureOwner(userId: string) {
  let owner = await prisma.owner.findUnique({ where: { userId } });
  if (!owner) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    owner = await prisma.owner.create({
      data: {
        userId,
        businessName: user?.name || "ผู้ประกอบการที่พัก",
        contactEmail: user?.email || null,
        verificationStatus: "PENDING",
      },
    });
    if (user && user.role === "USER") {
      await prisma.user.update({ where: { id: userId }, data: { role: "OWNER" } });
    }
  }
  return owner;
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owner = await prisma.owner.findUnique({ where: { userId: session.userId } });
  if (!owner) return NextResponse.json({ owner: null, listings: [] });

  const listings = await prisma.ownerListing.findMany({
    where: { ownerId: owner.id },
    include: {
      accommodation: {
        include: {
          type: true,
          address: true,
          coordinate: true,
          prices: true,
          images: true,
          amenities: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ owner, listings });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อนลงประกาศ" }, { status: 401 });

  const body = await req.json();
  const parsed = listingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "ข้อมูลประกาศไม่ครบถ้วน" }, { status: 400 });
  }

  const data = parsed.data;
  const owner = await ensureOwner(session.userId);
  const type = await prisma.accommodationType.findUnique({ where: { slug: data.typeSlug } });
  if (!type) return NextResponse.json({ error: "ไม่พบประเภทที่พักที่ระบุ" }, { status: 400 });

  const ownerProvider = await prisma.accommodationProvider.findUnique({ where: { code: "owner_direct" } });

  const allImageUrls = [
    ...(data.imageUrls ?? []),
    ...(data.imageUrl ? [data.imageUrl] : []),
  ].filter((u) => u.startsWith("/uploads/") || u.startsWith("https://") || u.startsWith("http://"));

  const slug = `owner-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const acc = await prisma.accommodation.create({
    data: {
      slug,
      title: data.title,
      description: data.description,
      typeId: type.id,
      bedrooms: data.bedrooms ?? null,
      bathrooms: data.bathrooms ?? null,
      areaSqm: data.areaSqm ?? null,
      maxGuests: data.maxGuests ?? null,
      minContractMonths: data.minContractMonths ?? null,
      depositMonths: data.depositMonths ?? null,
      waterIncluded: data.waterIncluded ?? false,
      electricityIncluded: data.electricityIncluded ?? false,
      isDemo: false,
      sourceType: "OWNER_SUBMITTED",
      dataFreshness: "USER_SUBMITTED",
      verificationStatus: "PENDING_REVIEW", // Admin moderates before full verification badge
      availabilityStatus: "CONFIRMED_AVAILABLE",
      primaryProviderId: ownerProvider?.id ?? null,
      lastSyncedAt: new Date(),
      address: {
        create: {
          fullAddress: data.fullAddress,
          subdistrict: data.subdistrict ?? null,
          district: data.district,
          province: data.province,
          postalCode: data.postalCode ?? null,
        },
      },
      coordinate: {
        create: {
          latitude: data.latitude,
          longitude: data.longitude,
        },
      },
      amenities: {
        create: {
          furnished: Boolean(data.amenities?.furnished),
          airCon: Boolean(data.amenities?.airCon),
          waterHeater: Boolean(data.amenities?.waterHeater),
          wifi: Boolean(data.amenities?.wifi),
          parking: Boolean(data.amenities?.parking),
          elevator: Boolean(data.amenities?.elevator),
          fitness: Boolean(data.amenities?.fitness),
          pool: Boolean(data.amenities?.pool),
          security: Boolean(data.amenities?.security),
          cctv: Boolean(data.amenities?.cctv),
          petFriendly: Boolean(data.amenities?.petFriendly),
          smokingAllowed: Boolean(data.amenities?.smokingAllowed),
          kitchen: Boolean(data.amenities?.kitchen),
          washingMachine: Boolean(data.amenities?.washingMachine),
          balcony: Boolean(data.amenities?.balcony),
        },
      },
      prices: {
        create: {
          providerId: ownerProvider?.id ?? null,
          periodType: data.periodType,
          amount: data.priceAmount,
          currency: "THB",
          sourceLabel: `เจ้าของประกาศ (${owner.businessName})`,
          isDemo: false,
        },
      },
      ...(allImageUrls.length > 0
        ? {
            images: {
              create: allImageUrls.map((url, idx) => ({
                url,
                isCover: idx === 0,
                isRealPhoto: true,
                licenseInfo: "Owner uploaded image",
                sortOrder: idx,
              })),
            },
          }
        : {}),
      ownerListing: {
        create: {
          ownerId: owner.id,
          listingStatus: "PENDING_REVIEW",
        },
      },
    },
  });

  if (data.categorySlugs.length > 0) {
    const cats = await prisma.accommodationCategory.findMany({
      where: { slug: { in: data.categorySlugs } },
    });
    for (const c of cats) {
      await prisma.accommodationCategoryMapping.create({
        data: { accommodationId: acc.id, categoryId: c.id },
      });
    }
  }

  evaluateAlertsForNewAccommodation({
    id: acc.id,
    slug: acc.slug,
    title: acc.title,
    province: data.province,
    district: data.district,
    priceAmount: data.priceAmount,
  }).catch(() => {});

  return NextResponse.json({ accommodation: acc }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owner = await prisma.owner.findUnique({ where: { userId: session.userId } });
  if (!owner) return NextResponse.json({ error: "Not an owner" }, { status: 403 });

  const body = await req.json();
  const { accommodationId, listingStatus, availabilityStatus, title, description, priceAmount } = body;
  if (!accommodationId) return NextResponse.json({ error: "Missing accommodationId" }, { status: 400 });

  const ownerListing = await prisma.ownerListing.findFirst({
    where: { accommodationId, ownerId: owner.id },
  });
  if (!ownerListing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

  if (listingStatus) {
    await prisma.ownerListing.update({
      where: { id: ownerListing.id },
      data: { listingStatus },
    });
  }

  await prisma.accommodation.update({
    where: { id: accommodationId },
    data: {
      ...(title ? { title: String(title) } : {}),
      ...(description ? { description: String(description) } : {}),
      ...(availabilityStatus ? { availabilityStatus } : {}),
      updatedAt: new Date(),
    },
  });

  if (typeof priceAmount === "number" && priceAmount > 0) {
    await prisma.accommodationPrice.updateMany({
      where: { accommodationId },
      data: { amount: priceAmount, lastVerifiedAt: new Date() },
    });
  }

  return NextResponse.json({ ok: true });
}
