import { NextRequest, NextResponse } from "next/server";
import { getSmartRecommendations } from "@/lib/recommendations";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const budgetMax = sp.get("budgetMax") ? Number(sp.get("budgetMax")) : undefined;
    const periodType = (sp.get("periodType") as "DAILY" | "MONTHLY") || undefined;
    const targetLat = sp.get("lat") ? Number(sp.get("lat")) : undefined;
    const targetLng = sp.get("lng") ? Number(sp.get("lng")) : undefined;
    const maxCommuteMinutes = sp.get("maxCommuteMinutes") ? Number(sp.get("maxCommuteMinutes")) : undefined;
    const categorySlug = sp.get("category")?.trim() || undefined;
    const includeDemo = sp.get("includeDemo") !== "false";

    const recommendations = await getSmartRecommendations({
      budgetMax,
      periodType,
      targetLat,
      targetLng,
      maxCommuteMinutes,
      categorySlug,
      includeDemo,
      limit: 6,
    });

    return NextResponse.json({ recommendations });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load recommendations" },
      { status: 500 }
    );
  }
}
