import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owner = await prisma.owner.findUnique({ where: { userId: session.userId } });

  const [myBookings, ownerBookings] = await Promise.all([
    prisma.booking.findMany({
      where: { userId: session.userId },
      include: {
        accommodation: {
          select: { id: true, slug: true, title: true, sourceType: true, primarySourceUrl: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    owner
      ? prisma.booking.findMany({
          where: { accommodation: { ownerListing: { ownerId: owner.id } } },
          include: {
            user: { select: { name: true, email: true } },
            accommodation: { select: { id: true, slug: true, title: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  return NextResponse.json({ myBookings, ownerBookings });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อนส่งคำขอจอง" }, { status: 401 });

  const { accommodationId, checkInDate, checkOutDate, guestsCount, note } = await req.json();
  if (!accommodationId || !checkInDate) {
    return NextResponse.json({ error: "กรุณาระบุวันที่เข้าพัก" }, { status: 400 });
  }

  const acc = await prisma.accommodation.findUnique({
    where: { id: accommodationId },
    include: { ownerListing: true, prices: { take: 1 } },
  });

  if (!acc) return NextResponse.json({ error: "ไม่พบที่พัก" }, { status: 404 });

  // Strict Rule (Section 10.2 & 19): Never falsely claim confirmed booking for external listings
  const isExternal = acc.sourceType !== "OWNER_SUBMITTED";
  const status = isExternal ? "EXTERNAL_REDIRECT" : "INQUIRY_SENT";

  const booking = await prisma.booking.create({
    data: {
      userId: session.userId,
      accommodationId: acc.id,
      checkInDate: new Date(checkInDate),
      checkOutDate: checkOutDate ? new Date(checkOutDate) : null,
      guestsCount: Number(guestsCount || 1),
      totalAmount: acc.prices[0]?.amount ?? null,
      status,
      note: note ?? null,
    },
  });

  return NextResponse.json({
    booking,
    message: isExternal
      ? "บันทึกประวัติแล้ว กรุณาดำเนินการจองต่อที่เว็บไซต์ต้นทางเพื่อยืนยันห้องว่างจริง"
      : "ส่งคำขอสอบถาม/จองไปยังผู้ประกอบการแล้ว (สถานะ: รอผู้ประกอบการยืนยัน)",
  }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bookingId, status } = await req.json();
  if (!bookingId || !["CONFIRMED", "CANCELLED", "PENDING_CONFIRMATION"].includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const owner = await prisma.owner.findUnique({ where: { userId: session.userId } });
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { accommodation: { include: { ownerListing: true } } },
  });

  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  const isOwner = owner && booking.accommodation.ownerListing?.ownerId === owner.id;
  const isBookerCancelling = booking.userId === session.userId && status === "CANCELLED";

  if (!isOwner && !isBookerCancelling) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { status },
  });

  await prisma.notification.create({
    data: {
      userId: booking.userId,
      type: "BOOKING",
      title: `อัปเดตสถานะการจอง: ${booking.accommodation.title}`,
      body: `สถานะคำขอของคุณถูกเปลี่ยนเป็น ${status}`,
      linkUrl: "/owner/bookings",
    },
  });

  return NextResponse.json({ booking: updated });
}
