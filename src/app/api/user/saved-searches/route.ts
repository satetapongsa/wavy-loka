import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const savedSearches = await prisma.savedSearch.findMany({
    where: { userId: session.userId },
    include: { alerts: true },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ savedSearches });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, queryJson, resultCount, enableAlert, targetBudget } = await req.json();
  if (!name || !queryJson) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const saved = await prisma.savedSearch.create({
    data: {
      userId: session.userId,
      name: String(name).slice(0, 120),
      queryJson: typeof queryJson === "string" ? queryJson : JSON.stringify(queryJson),
      resultCount: typeof resultCount === "number" ? resultCount : null,
      ...(enableAlert
        ? {
            alerts: {
              create: {
                userId: session.userId,
                alertType: "NEW_LISTING",
                targetBudget: typeof targetBudget === "number" ? targetBudget : null,
              },
            },
          }
        : {}),
    },
    include: { alerts: true },
  });
  return NextResponse.json({ savedSearch: saved }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.savedSearch.deleteMany({
    where: { id, userId: session.userId },
  });
  return NextResponse.json({ ok: true });
}
