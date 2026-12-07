import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const messages = await prisma.message.findMany({
    where: {
      OR: [{ senderId: session.userId }, { receiverId: session.userId }],
    },
    include: {
      sender: { select: { id: true, name: true, email: true } },
      receiver: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  // Mark incoming messages as read
  await prisma.message.updateMany({
    where: { receiverId: session.userId, isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ currentUserId: session.userId, messages });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });

  const { receiverId, body, accommodationId, subject } = await req.json();
  if (!receiverId || !body || String(body).trim().length < 1) {
    return NextResponse.json({ error: "ข้อมูลข้อความไม่ครบถ้วน" }, { status: 400 });
  }

  const msg = await prisma.message.create({
    data: {
      senderId: session.userId,
      receiverId,
      accommodationId: accommodationId ?? null,
      subject: subject ?? "ข้อความสนทนา WAVYLOKA",
      body: String(body).trim(),
    },
    include: {
      sender: { select: { id: true, name: true, email: true } },
      receiver: { select: { id: true, name: true, email: true } },
    },
  });

  await prisma.notification.create({
    data: {
      userId: receiverId,
      type: "MESSAGE",
      title: `ข้อความใหม่จาก ${session.name}`,
      body: String(body).trim().slice(0, 120),
      linkUrl: "/messages",
    },
  });

  return NextResponse.json({ message: msg }, { status: 201 });
}
