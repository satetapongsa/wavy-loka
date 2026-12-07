import { describe, expect, it } from "vitest";
import { calculateStraightLineDistanceMeters, formatDistance, getBoundingBox, isValidCoordinate } from "@/lib/geo";
import { detectDuplicateAccommodation, bigramSimilarity } from "@/lib/providers/duplicate-detector";
import { computeCompletenessScore } from "@/lib/completeness";
import { geocodeThailandPlace } from "@/lib/geocode";
import { calculateTotalMonthlyCost } from "@/lib/commute-cost";
import { matchesAlertCriteria } from "@/lib/alerts";

describe("Geospatial Utilities", () => {
  it("calculates straight-line Haversine distance accurately between BTS Siam and BTS Asok", () => {
    const siam = { latitude: 13.7456, longitude: 100.5341 };
    const asok = { latitude: 13.7367, longitude: 100.5603 };
    const dist = calculateStraightLineDistanceMeters(siam, asok);
    // ~3.0 km straight-line
    expect(dist).toBeGreaterThan(2800);
    expect(dist).toBeLessThan(3300);
  });

  it("validates coordinates properly", () => {
    expect(isValidCoordinate(13.7563, 100.5018)).toBe(true);
    expect(isValidCoordinate(95, 100)).toBe(false);
    expect(isValidCoordinate(13, 185)).toBe(false);
  });

  it("formats distances in Thai and English", () => {
    expect(formatDistance(450, "th")).toBe("450 ม.");
    expect(formatDistance(2400, "th")).toBe("2.4 กม.");
    expect(formatDistance(2400, "en")).toBe("2.4 km");
  });

  it("builds valid bounding box", () => {
    const bbox = getBoundingBox({ latitude: 13.75, longitude: 100.55 }, 2000);
    expect(bbox.minLat).toBeLessThan(13.75);
    expect(bbox.maxLat).toBeGreaterThan(13.75);
    expect(bbox.minLng).toBeLessThan(100.55);
    expect(bbox.maxLng).toBeGreaterThan(100.55);
  });
});

describe("Duplicate Detection Engine (Strict Rule 4.4)", () => {
  it("never merges distinct properties with identical names if > 150m apart", () => {
    const match = detectDuplicateAccommodation(
      { title: "Grand Palace Hotel", latitude: 13.7500, longitude: 100.4913 },
      [{ id: "acc-1", title: "Grand Palace Hotel", latitude: 13.7800, longitude: 100.5500 }]
    );
    expect(match).toBeNull();
  });

  it("merges matching property within 150m with high title similarity", () => {
    const match = detectDuplicateAccommodation(
      { title: "Asok Modern Residence", latitude: 13.7392, longitude: 100.5621 },
      [{ id: "acc-2", title: "Asok Modern Residence Bangkok", latitude: 13.7393, longitude: 100.5622 }]
    );
    expect(match).not.toBeNull();
    expect(match?.matchedId).toBe("acc-2");
    expect(match?.confidence).toBeGreaterThan(0.7);
  });

  it("computes bigram similarity", () => {
    expect(bigramSimilarity("Siam Hostel", "Siam Hostel")).toBe(1);
    expect(bigramSimilarity("Siam Hostel", "Chiang Mai Resort")).toBeLessThan(0.3);
  });

  it("ranks listings with complete data (price + image + location) highest", () => {
    const complete = computeCompletenessScore({
      isDemo: true,
      prices: [{ amount: 3900 }],
      images: [{ url: "https://example.com/a.jpg" }],
      address: { province: "Bangkok" },
      coordinate: { latitude: 13.7, longitude: 100.5 },
    });
    const imageOnly = computeCompletenessScore({
      isDemo: false,
      prices: [],
      images: [{ url: "https://example.com/b.jpg" }],
      address: { province: "Bangkok" },
      coordinate: { latitude: 13.7, longitude: 100.5 },
    });
    expect(complete).toBeGreaterThan(imageOnly);
  });

  it("resolves Thai street, intersection, and neighborhood queries to real coordinates", async () => {
    const asok = await geocodeThailandPlace("แยกอโศก");
    expect(asok.length).toBeGreaterThan(0);
    expect(asok[0].latitude).toBeCloseTo(13.7367, 2);

    const nimman = await geocodeThailandPlace("นิมมาน");
    expect(nimman.length).toBeGreaterThan(0);
    expect(nimman[0].latitude).toBeCloseTo(18.7967, 2);
  });

  it("calculates total monthly cost (rent + round-trip commute)", () => {
    const res = calculateTotalMonthlyCost({
      monthlyRentThb: 4000,
      oneWayFareThb: 35,
      oneWayMinutes: 25,
      commuteDaysPerMonth: 22,
    });
    expect(res.monthlyTransitCostThb).toBe(1540);
    expect(res.totalMonthlyCostThb).toBe(5540);
    expect(res.monthlyCommuteHours).toBe(18.3);
  });

  it("evaluates search alerts accurately against budget and query", () => {
    const acc = { id: "1", slug: "asok-room", title: "Asok Room", province: "กรุงเทพมหานคร", district: "วัฒนา", priceAmount: 4200 };
    expect(matchesAlertCriteria(acc, "q=asok&maxPrice=5000", 5000)).toBe(true);
    expect(matchesAlertCriteria(acc, "q=asok&maxPrice=3500", 5000)).toBe(false);
    expect(matchesAlertCriteria(acc, "q=chiangmai&maxPrice=5000", 5000)).toBe(false);
  });
});
