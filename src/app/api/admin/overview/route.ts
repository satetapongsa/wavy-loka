import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession, isAdminRole } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  const [
    totalAccommodations,
    liveAccommodations,
    demoAccommodations,
    pendingReviewCount,
    totalUsers,
    totalOwners,
    totalSearches,
    totalFavorites,
    openReports,
    providers,
    recentSyncLogs,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.accommodation.count({ where: { deletedAt: null } }),
    prisma.accommodation.count({ where: { deletedAt: null, isDemo: false } }),
    prisma.accommodation.count({ where: { deletedAt: null, isDemo: true } }),
    prisma.accommodation.count({ where: { deletedAt: null, verificationStatus: "PENDING_REVIEW" } }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.owner.count(),
    prisma.searchHistory.count(),
    prisma.accommodationFavorite.count(),
    prisma.report.count({ where: { status: "OPEN" } }),
    prisma.accommodationProvider.findMany({ orderBy: { name: "asc" } }),
    prisma.providerSyncLog.findMany({
      include: { provider: { select: { code: true, name: true } } },
      orderBy: { startedAt: "desc" },
      take: 20,
    }),
    prisma.auditLog.findMany({
      include: { actor: { select: { email: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return NextResponse.json({
    metrics: {
      totalAccommodations,
      liveAccommodations,
      demoAccommodations,
      pendingReviewCount,
      totalUsers,
      totalOwners,
      totalSearches,
      totalFavorites,
      openReports,
    },
    providers,
    recentSyncLogs,
    recentAuditLogs,
  });
}
