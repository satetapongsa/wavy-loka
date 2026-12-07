import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const [accCount, stationCount, providerCount] = await Promise.all([
      prisma.accommodation.count({ where: { deletedAt: null } }),
      prisma.transitStation.count(),
      prisma.accommodationProvider.count(),
    ]);
    return NextResponse.json({
      status: "ok",
      service: "WAVYLOKA",
      timestamp: new Date().toISOString(),
      database: "connected",
      counts: {
        accommodations: accCount,
        transitStations: stationCount,
        providers: providerCount,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        error: err instanceof Error ? err.message : "Health check failed",
      },
      { status: 500 }
    );
  }
}
