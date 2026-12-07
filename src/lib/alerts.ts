import { prisma } from "./prisma";

export interface AlertMatchInput {
  id: string;
  slug: string;
  title: string;
  province?: string | null;
  district?: string | null;
  priceAmount?: number | null;
}

export function matchesAlertCriteria(
  acc: AlertMatchInput,
  queryString: string,
  targetBudget?: number | null
): boolean {
  if (targetBudget && acc.priceAmount && acc.priceAmount > targetBudget) {
    return false;
  }

  const params = new URLSearchParams(queryString);
  const maxPrice = params.get("maxPrice") ? Number(params.get("maxPrice")) : null;
  if (maxPrice && acc.priceAmount && acc.priceAmount > maxPrice) {
    return false;
  }

  const q = params.get("q")?.trim().toLowerCase();
  if (q) {
    const haystack = `${acc.title} ${acc.province || ""} ${acc.district || ""}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  return true;
}

export async function evaluateAlertsForNewAccommodation(acc: AlertMatchInput) {
  try {
    const alerts = await prisma.searchAlert.findMany({
      where: { isActive: true },
      include: { savedSearch: true },
    });

    for (const alert of alerts) {
      if (!alert.savedSearch) continue;
      const matched = matchesAlertCriteria(acc, alert.savedSearch.queryJson, alert.targetBudget);
      if (matched) {
        await prisma.notification.create({
          data: {
            userId: alert.userId,
            type: "NEW_LISTING",
            title: `พบที่พักใหม่ตรงกับการค้นหา "${alert.savedSearch.name}"`,
            body: `${acc.title}${acc.priceAmount ? ` — ${acc.priceAmount.toLocaleString()} บาท` : ""}`,
            linkUrl: `/accommodation/${acc.slug}`,
          },
        });
        await prisma.searchAlert.update({
          where: { id: alert.id },
          data: { lastTriggered: new Date() },
        });
      }
    }
  } catch {
    // Non-blocking alert evaluation
  }
}
