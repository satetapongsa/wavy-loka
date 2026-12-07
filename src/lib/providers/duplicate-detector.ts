import { calculateStraightLineDistanceMeters } from "../geo";

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\[demo\]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function bigramSimilarity(a: string, b: string): number {
  const s1 = normalizeTitle(a);
  const s2 = normalizeTitle(b);
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (s1.length < 2 || s2.length < 2) return 0;

  const bigrams1 = new Map<string, number>();
  for (let i = 0; i < s1.length - 1; i++) {
    const bg = s1.slice(i, i + 2);
    bigrams1.set(bg, (bigrams1.get(bg) ?? 0) + 1);
  }

  let intersection = 0;
  for (let i = 0; i < s2.length - 1; i++) {
    const bg = s2.slice(i, i + 2);
    const count = bigrams1.get(bg) ?? 0;
    if (count > 0) {
      intersection++;
      bigrams1.set(bg, count - 1);
    }
  }

  return (2 * intersection) / (s1.length - 1 + (s2.length - 1));
}

export interface DuplicateCandidate {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  fullAddress?: string;
}

export interface DuplicateMatchResult {
  matchedId: string;
  confidence: number;
  reason: string;
}

/**
 * Duplicate Detection Rule (Section 4.4):
 * Never merges properties solely because names are similar.
 * Requires BOTH spatial proximity (<= 150m) AND strong title/address similarity.
 */
export function detectDuplicateAccommodation(
  incoming: { title: string; latitude: number; longitude: number; fullAddress?: string },
  candidates: DuplicateCandidate[]
): DuplicateMatchResult | null {
  let bestMatch: DuplicateMatchResult | null = null;

  for (const cand of candidates) {
    const distanceMeters = calculateStraightLineDistanceMeters(
      { latitude: incoming.latitude, longitude: incoming.longitude },
      { latitude: cand.latitude, longitude: cand.longitude }
    );

    // Must be physically close (within 150m) to avoid false merges
    if (distanceMeters > 150) continue;

    const titleSim = bigramSimilarity(incoming.title, cand.title);
    const addrSim =
      incoming.fullAddress && cand.fullAddress ? bigramSimilarity(incoming.fullAddress, cand.fullAddress) : 0;

    // Very close (<30m) with moderate title match, or <150m with high title match
    const isMatch =
      (distanceMeters <= 30 && titleSim >= 0.65) ||
      (distanceMeters <= 150 && titleSim >= 0.82) ||
      (distanceMeters <= 50 && addrSim >= 0.85 && titleSim >= 0.5);

    if (isMatch) {
      const confidence = Math.min(0.99, Number((titleSim * 0.7 + (1 - distanceMeters / 200) * 0.3).toFixed(2)));
      if (!bestMatch || confidence > bestMatch.confidence) {
        bestMatch = {
          matchedId: cand.id,
          confidence,
          reason: `Coordinate distance ${distanceMeters}m + title similarity ${(titleSim * 100).toFixed(0)}%`,
        };
      }
    }
  }

  return bestMatch;
}
