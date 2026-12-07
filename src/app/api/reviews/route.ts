import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

const reviewSchema = z.object({
  accommodationId: z.string().min(1),
  rating: z.number().min(1).max(5),
  comment: z.string().min(5, "กรุณาเขียนรีวิวอย่างน้อย 5 ตัวอักษร").max(1000),
});

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อนเขียนรีวิว" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลรีวิวไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const { accommodationId, rating, comment } = parsed.data;
    const acc = await prisma.accommodation.findUnique({ where: { id: accommodationId } });
    if (!acc) {
      return NextResponse.json({ error: "ไม่พบที่พัก" }, { status: 404 });
    }

    const review = await prisma.accommodationReview.create({
      data: {
        accommodationId,
        userId: session.userId,
        authorName: session.name,
        rating,
        comment: comment.trim(),
        sourceName: "WAVYLOKA Verified User",
        isVerified: true,
        isDemo: false,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "บันทึกรีวิวไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
