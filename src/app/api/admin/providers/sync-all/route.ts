import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { runAllEnabledProvidersSync } from "@/lib/providers/scheduler";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") || "";
  const isCronAuthorized = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  const session = await getCurrentSession();
  const isAdmin = Boolean(session && isAdminRole(session.role));

  if (!isCronAuthorized && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const report = await runAllEnabledProvidersSync(isCronAuthorized ? "SCHEDULED" : "MANUAL");

  if (session) {
    await prisma.auditLog.create({
      data: {
        actorId: session.userId,
        action: "SYNC_ALL_PROVIDERS",
        entityType: "AccommodationProvider",
        metadata: JSON.stringify({ providersProcessed: report.providersProcessed }),
      },
    });
  }

  return NextResponse.json(report);
}
