import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, hashPassword, verifyPassword } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  if (body.newPassword) {
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "ไม่พบบัญชีผู้ใช้" }, { status: 404 });
    }
    const valid = await verifyPassword(String(body.currentPassword || ""), user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "รหัสผ่านปัจจุบันไม่ถูกต้อง" }, { status: 400 });
    }
    if (String(body.newPassword).length < 8) {
      return NextResponse.json({ error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร" }, { status: 400 });
    }
    await prisma.user.update({
      where: { id: session.userId },
      data: { passwordHash: await hashPassword(String(body.newPassword)) },
    });
    return NextResponse.json({ ok: true, message: "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว" });
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: {
      ...(body.name ? { name: String(body.name).trim() } : {}),
      profile: {
        upsert: {
          create: {
            phone: body.phone || null,
            lineId: body.lineId || null,
            occupation: body.occupation || null,
            bio: body.bio || null,
          },
          update: {
            phone: body.phone ?? undefined,
            lineId: body.lineId ?? undefined,
            occupation: body.occupation ?? undefined,
            bio: body.bio ?? undefined,
          },
        },
      },
      preferences: {
        upsert: {
          create: {
            language: body.language || "th",
            currency: body.currency || "THB",
            defaultBudgetMax: body.defaultBudgetMax ? Number(body.defaultBudgetMax) : null,
            maxCommuteMinutes: body.maxCommuteMinutes ? Number(body.maxCommuteMinutes) : 45,
            notifyPriceDrop: body.notifyPriceDrop ?? true,
            notifyNewListings: body.notifyNewListings ?? true,
          },
          update: {
            language: body.language ?? undefined,
            currency: body.currency ?? undefined,
            defaultBudgetMax: body.defaultBudgetMax !== undefined ? Number(body.defaultBudgetMax) : undefined,
            maxCommuteMinutes: body.maxCommuteMinutes !== undefined ? Number(body.maxCommuteMinutes) : undefined,
            notifyPriceDrop: body.notifyPriceDrop ?? undefined,
            notifyNewListings: body.notifyNewListings ?? undefined,
          },
        },
      },
    },
  });

  return NextResponse.json({ ok: true });
}
