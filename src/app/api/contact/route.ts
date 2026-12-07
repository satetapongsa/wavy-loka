import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อนส่งข้อความ" }, { status: 401 });
  }

  const { accommodationId, receiverId, subject, body } = await req.json();
  if (!body || String(body).trim().length < 5) {
    return NextResponse.json({ error: "กรุณากรอกข้อความอย่างน้อย 5 ตัวอักษร" }, { status: 400 });
  }

  let targetReceiverId = receiverId;
  if (!targetReceiverId && accommodationId) {
    const acc = await prisma.accommodation.findUnique({
      where: { id: accommodationId },
      include: { ownerListing: { include: { owner: true } } },
    });
    targetReceiverId = acc?.ownerListing?.owner.userId;
  }

  if (!targetReceiverId) {
    // Fallback to any admin user for platform inquiry
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    targetReceiverId = admin?.id;
  }

  if (!targetReceiverId) {
    return NextResponse.json({ error: "ไม่พบผู้รับข้อความ กรุณาติดต่อผ่านช่องทางเว็บไซต์ต้นทาง" }, { status: 400 });
  }

  const msg = await prisma.message.create({
    data: {
      senderId: session.userId,
      receiverId: targetReceiverId,
      accommodationId: accommodationId ?? null,
      subject: subject ? String(subject).slice(0, 120) : "สอบถามข้อมูลที่พักผ่าน WAVYLOKA",
      body: String(body),
    },
  });

  await prisma.notification.create({
    data: {
      userId: targetReceiverId,
      type: "MESSAGE",
      title: "มีข้อความใหม่ถึงคุณ",
      body: String(body).slice(0, 100),
      linkUrl: "/notifications",
    },
  });

  return NextResponse.json({ message: msg }, { status: 201 });
}
