import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, isAdminRole } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      createdAt: true,
      owner: { select: { businessName: true, verificationStatus: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { userId, status, role } = await req.json();
  if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(status ? { status } : {}),
      ...(role ? { role } : {}),
    },
    select: { id: true, email: true, name: true, role: true, status: true },
  });

  await prisma.auditLog.create({
    data: {
      actorId: session.userId,
      action: "USER_STATUS_UPDATED",
      entityType: "User",
      entityId: userId,
      metadata: JSON.stringify({ status, role }),
    },
  });

  return NextResponse.json({ user: updated });
}
