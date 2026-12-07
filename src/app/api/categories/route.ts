import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [categories, types] = await Promise.all([
    prisma.accommodationCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.accommodationType.findMany({
      orderBy: { nameTh: "asc" },
    }),
  ]);
  return NextResponse.json({ categories, types });
}
