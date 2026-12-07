import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, isAdminRole } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const providers = await prisma.accommodationProvider.findMany({
    include: {
      _count: { select: { sourceRecords: true, syncLogs: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ providers });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id, isEnabled, syncFrequencyMins, rateLimitPerMinute } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing provider id" }, { status: 400 });

  const updated = await prisma.accommodationProvider.update({
    where: { id },
    data: {
      ...(typeof isEnabled === "boolean" ? { isEnabled } : {}),
      ...(typeof syncFrequencyMins === "number" ? { syncFrequencyMins } : {}),
      ...(typeof rateLimitPerMinute === "number" ? { rateLimitPerMinute } : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: session.userId,
      action: "PROVIDER_CONFIG_UPDATED",
      entityType: "AccommodationProvider",
      entityId: id,
      metadata: JSON.stringify({ isEnabled, syncFrequencyMins, rateLimitPerMinute }),
    },
  });

  return NextResponse.json({ provider: updated });
}
