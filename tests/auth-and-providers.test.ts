import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword, signSessionToken, verifySessionToken } from "@/lib/auth";
import { AgodaProvider, BookingProvider, OwnerListingProvider } from "@/lib/providers/partner-providers";
import { OpenStreetMapProvider } from "@/lib/providers/osm-provider";

describe("Authentication & Security", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("StrongPass!2026");
    expect(hash).not.toBe("StrongPass!2026");
    expect(await verifyPassword("StrongPass!2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens", async () => {
    const token = await signSessionToken({
      userId: "u-123",
      email: "user@wavyloka.local",
      name: "Test User",
      role: "USER",
    });
    const payload = await verifySessionToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.userId).toBe("u-123");
    expect(payload?.role).toBe("USER");
  });
});

describe("Provider Integration Integrity (Strict Rule 19)", () => {
  it("returns SKIPPED_NO_CREDENTIALS for unconfigured partner APIs instead of fabricating data", async () => {
    delete process.env.AGODA_API_KEY;
    delete process.env.BOOKING_API_KEY;

    const agoda = new AgodaProvider();
    const booking = new BookingProvider();

    expect(agoda.isConfigured()).toBe(false);
    expect(booking.isConfigured()).toBe(false);

    const agodaRes = await agoda.fetchAccommodations();
    expect(agodaRes.status).toBe("SKIPPED_NO_CREDENTIALS");
    expect(agodaRes.records).toHaveLength(0);
  });

  it("marks OpenStreetMapProvider and OwnerListingProvider as configured", () => {
    expect(new OpenStreetMapProvider().isConfigured()).toBe(true);
    expect(new OwnerListingProvider().isConfigured()).toBe(true);
  });
});
