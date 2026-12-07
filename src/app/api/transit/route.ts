import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const lines = await prisma.transitLine.findMany({
      include: {
        stations: {
          orderBy: { sequenceOrder: "asc" },
        },
      },
      orderBy: { code: "asc" },
    });

    return NextResponse.json({
      lines,
      isLiveGtfsConnected: Boolean(process.env.GTFS_RT_FEED_URL),
      dataSource: "Open Transit Topology (BTS / MRT / ARL / SRT)",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load transit lines" },
      { status: 500 }
    );
  }
}
