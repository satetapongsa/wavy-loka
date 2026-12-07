import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const favorites = await prisma.accommodationFavorite.findMany({
    where: { userId: session.userId },
    include: {
      accommodation: {
        include: {
          type: true,
          address: true,
          coordinate: true,
          prices: { orderBy: { amount: "asc" }, take: 1 },
          images: { take: 1 },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ favorites });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบเพื่อบันทึกรายการโปรด" }, { status: 401 });

  const { accommodationId, note } = await req.json();
  if (!accommodationId) return NextResponse.json({ error: "Missing accommodationId" }, { status: 400 });

  const fav = await prisma.accommodationFavorite.upsert({
    where: { userId_accommodationId: { userId: session.userId, accommodationId } },
    update: { note: note ?? null },
    create: { userId: session.userId, accommodationId, note: note ?? null },
  });
  return NextResponse.json({ favorite: fav }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const accommodationId = req.nextUrl.searchParams.get("accommodationId");
  if (!accommodationId) return NextResponse.json({ error: "Missing accommodationId" }, { status: 400 });

  await prisma.accommodationFavorite.deleteMany({
    where: { userId: session.userId, accommodationId },
  });
  return NextResponse.json({ ok: true });
}
