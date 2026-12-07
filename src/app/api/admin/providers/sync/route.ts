import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { runProviderSync } from "@/lib/providers/sync-engine";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { providerCode, province, limit } = await req.json();
  if (!providerCode) {
    return NextResponse.json({ error: "Missing providerCode" }, { status: 400 });
  }

  const result = await runProviderSync(providerCode, "MANUAL", { province, limit });

  await prisma.auditLog.create({
    data: {
      actorId: session.userId,
      action: "MANUAL_PROVIDER_SYNC",
      entityType: "AccommodationProvider",
      entityId: providerCode,
      metadata: JSON.stringify(result),
    },
  });

  return NextResponse.json(result);
}
