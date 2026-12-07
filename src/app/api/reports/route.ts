import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  const { accommodationId, reason, details } = await req.json();

  if (!accommodationId || !reason) {
    return NextResponse.json({ error: "กรุณาระบุเหตุผลในการรายงาน" }, { status: 400 });
  }

  const report = await prisma.report.create({
    data: {
      reporterId: session?.userId ?? null,
      accommodationId,
      reason,
      details: details ?? null,
      status: "OPEN",
    },
  });

  return NextResponse.json({ report }, { status: 201 });
}
