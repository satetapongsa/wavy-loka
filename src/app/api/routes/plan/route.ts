import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { planMultimodalRoutes } from "@/lib/routing";
import { isValidCoordinate } from "@/lib/geo";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

const planSchema = z.object({
  originLat: z.number(),
  originLng: z.number(),
  destinationLat: z.number(),
  destinationLng: z.number(),
  originLabel: z.string().optional(),
  destinationLabel: z.string().optional(),
  accommodationId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = planSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลพิกัดไม่ถูกต้อง" }, { status: 400 });
    }

    const { originLat, originLng, destinationLat, destinationLng, originLabel, destinationLabel, accommodationId } =
      parsed.data;

    if (!isValidCoordinate(originLat, originLng) || !isValidCoordinate(destinationLat, destinationLng)) {
      return NextResponse.json({ error: "ค่า Latitude/Longitude อยู่นอกขอบเขตที่ถูกต้อง" }, { status: 400 });
    }

    const result = await planMultimodalRoutes(
      { latitude: originLat, longitude: originLng },
      { latitude: destinationLat, longitude: destinationLng },
      originLabel || "ตำแหน่งปัจจุบัน",
      destinationLabel || "ที่พักปลายทาง"
    );

    const session = await getCurrentSession();
    const fastest = result.options[0];
    if (fastest) {
      prisma.routeSearchHistory
        .create({
          data: {
            userId: session?.userId ?? null,
            originLat,
            originLng,
            destinationLat,
            destinationLng,
            accommodationId: accommodationId ?? null,
            selectedMode: fastest.mode,
            estimatedMinutes: fastest.totalDurationMinutes,
            distanceMeters: fastest.totalDistanceMeters,
            routingProvider: fastest.dataSource,
          },
        })
        .catch(() => {});
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Route planning failed" },
      { status: 500 }
    );
  }
}
