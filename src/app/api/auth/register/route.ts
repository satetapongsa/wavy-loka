import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";

const registerSchema = z.object({
  email: z.string().email("รูปแบบอีเมลไม่ถูกต้อง"),
  password: z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร"),
  name: z.string().min(2, "กรุณาระบุชื่อ-นามสกุล"),
  role: z.enum(["USER", "OWNER"]).optional().default("USER"),
  businessName: z.string().optional(),
  phone: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "อีเมลนี้ถูกใช้งานแล้ว" }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const user = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name.trim(),
        passwordHash,
        role: parsed.data.role,
        status: "ACTIVE",
        profile: {
          create: {
            phone: parsed.data.phone || null,
          },
        },
        preferences: {
          create: {
            language: "th",
            currency: "THB",
          },
        },
        ...(parsed.data.role === "OWNER"
          ? {
              owner: {
                create: {
                  businessName: parsed.data.businessName?.trim() || parsed.data.name.trim(),
                  contactEmail: email,
                  contactPhone: parsed.data.phone || null,
                  verificationStatus: "PENDING",
                },
              },
            }
          : {}),
      },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "สมัครสมาชิกไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
