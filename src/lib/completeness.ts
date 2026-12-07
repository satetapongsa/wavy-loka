export function computeCompletenessScore(item: {
  isDemo: boolean;
  prices: unknown[];
  images: unknown[];
  address?: unknown | null;
  coordinate?: unknown | null;
  popularityScore?: number;
}): number {
  let score = 0;
  const hasPrice = item.prices && item.prices.length > 0;
  const hasImage = item.images && item.images.length > 0;
  const hasLocation = Boolean(item.address && item.coordinate);

  if (hasPrice) score += 40;
  if (hasImage) score += 35;
  if (hasLocation) score += 20;
  // Bonus when all 3 (Price + Image + Location) are present together
  if (hasPrice && hasImage && hasLocation) score += 100;
  // Tie-breaker: prefer real non-demo listings when completeness is equal
  if (!item.isDemo) score += 5;
  score += Math.min(4, (item.popularityScore ?? 0) / 100);

  return score;
}
