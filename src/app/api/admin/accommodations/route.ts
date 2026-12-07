import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, isAdminRole } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const accommodations = await prisma.accommodation.findMany({
    where: { deletedAt: null },
    include: {
      type: true,
      address: true,
      primaryProvider: { select: { name: true, code: true } },
      prices: { take: 1 },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ accommodations });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id, verificationStatus, softDelete } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const updated = await prisma.accommodation.update({
    where: { id },
    data: {
      ...(verificationStatus ? { verificationStatus } : {}),
      ...(softDelete ? { deletedAt: new Date() } : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: session.userId,
      action: softDelete ? "ACCOMMODATION_DELETED" : "ACCOMMODATION_MODERATED",
      entityType: "Accommodation",
      entityId: id,
      metadata: JSON.stringify({ verificationStatus, softDelete }),
    },
  });

  return NextResponse.json({ accommodation: updated });
}
