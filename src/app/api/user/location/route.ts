import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { isValidCoordinate } from "@/lib/geo";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const locations = await prisma.userLocation.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json({ locations });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { latitude, longitude, accuracy, label, source } = await req.json();
  if (!isValidCoordinate(Number(latitude), Number(longitude))) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  await prisma.userLocation.updateMany({
    where: { userId: session.userId, isCurrent: true },
    data: { isCurrent: false },
  });

  const saved = await prisma.userLocation.create({
    data: {
      userId: session.userId,
      label: String(label || "ตำแหน่งปัจจุบัน").slice(0, 80),
      latitude: Number(latitude),
      longitude: Number(longitude),
      accuracy: typeof accuracy === "number" ? accuracy : null,
      source: source || "BROWSER_GEOLOCATION",
      isCurrent: true,
    },
  });

  await prisma.userPreference.upsert({
    where: { userId: session.userId },
    update: { locationConsent: true, locationConsentAt: new Date() },
    create: { userId: session.userId, locationConsent: true, locationConsentAt: new Date() },
  });

  return NextResponse.json({ location: saved }, { status: 201 });
}

export async function DELETE() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.userLocation.deleteMany({
    where: { userId: session.userId },
  });
  await prisma.userPreference.updateMany({
    where: { userId: session.userId },
    data: { locationConsent: false },
  });
  return NextResponse.json({ ok: true });
}
