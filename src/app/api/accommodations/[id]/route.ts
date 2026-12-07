import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateStraightLineDistanceMeters } from "@/lib/geo";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const accommodation = await prisma.accommodation.findFirst({
      where: {
        deletedAt: null,
        OR: [{ id }, { slug: id }],
      },
      include: {
        type: true,
        address: true,
        coordinate: true,
        amenities: true,
        images: { orderBy: { sortOrder: "asc" } },
        prices: {
          include: { provider: { select: { code: true, name: true } } },
          orderBy: { amount: "asc" },
        },
        availabilities: { orderBy: { checkedAt: "desc" }, take: 5 },
        primaryProvider: true,
        sourceRecords: {
          include: { provider: true },
        },
        categories: { include: { category: true } },
        reviews: {
          orderBy: { createdAt: "desc" },
          include: { user: { select: { name: true } } },
        },
        ownerListing: {
          include: {
            owner: {
              select: {
                id: true,
                businessName: true,
                contactPhone: true,
                contactEmail: true,
                lineId: true,
                verificationStatus: true,
                userId: true,
              },
            },
          },
        },
      },
    });

    if (!accommodation) {
      return NextResponse.json({ error: "ไม่พบข้อมูลที่พักที่ต้องการ" }, { status: 404 });
    }

    // Increment view count asynchronously
    prisma.accommodation
      .update({
        where: { id: accommodation.id },
        data: { viewCount: { increment: 1 } },
      })
      .catch(() => {});

    // Compute nearest 5 transit stations
    let nearbyStations: Array<{
      id: string;
      code: string;
      nameTh: string;
      nameEn: string;
      lineNameTh: string;
      colorHex: string;
      transitType: string;
      distanceMeters: number;
      latitude: number;
      longitude: number;
    }> = [];

    if (accommodation.coordinate) {
      const stations = await prisma.transitStation.findMany({
        include: { line: true },
      });
      nearbyStations = stations
        .map((st) => ({
          id: st.id,
          code: st.code,
          nameTh: st.nameTh,
          nameEn: st.nameEn,
          lineNameTh: st.line.nameTh,
          colorHex: st.line.colorHex,
          transitType: st.line.transitType,
          distanceMeters: calculateStraightLineDistanceMeters(accommodation.coordinate!, st),
          latitude: st.latitude,
          longitude: st.longitude,
        }))
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, 5);
    }

    return NextResponse.json({
      accommodation,
      nearbyStations,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load accommodation detail" },
      { status: 500 }
    );
  }
}
