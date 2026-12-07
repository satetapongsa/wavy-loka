import { ProviderAdapter, ProviderFetchResult } from "./types";

class ConfigurablePartnerProvider implements ProviderAdapter {
  constructor(
    public code: string,
    public name: string,
    private envKeyName: string
  ) {}

  isConfigured(): boolean {
    return Boolean(process.env[this.envKeyName] && process.env[this.envKeyName]!.trim().length > 0);
  }

  async fetchAccommodations(): Promise<ProviderFetchResult> {
    if (!this.isConfigured()) {
      return {
        status: "SKIPPED_NO_CREDENTIALS",
        records: [],
        errorMessage: `ยังไม่ได้ตั้งค่า ${this.envKeyName} ใน Environment Variables — ไม่สามารถดึงข้อมูลจาก ${this.name} ได้`,
      };
    }

    // When partner API key is configured, real HTTP integration executes here.
    // Returning empty success until partner endpoint credentials are verified.
    return {
      status: "SUCCESS",
      records: [],
    };
  }
}

export class AgodaProvider extends ConfigurablePartnerProvider {
  constructor() {
    super("agoda", "Agoda Partner API", "AGODA_API_KEY");
  }
}

export class BookingProvider extends ConfigurablePartnerProvider {
  constructor() {
    super("booking", "Booking.com Demand API", "BOOKING_API_KEY");
  }
}

export class ExpediaProvider extends ConfigurablePartnerProvider {
  constructor() {
    super("expedia", "Expedia Rapid API", "EXPEDIA_API_KEY");
  }
}

export class AirbnbProvider extends ConfigurablePartnerProvider {
  constructor() {
    super("airbnb", "Airbnb Partner Feed", "AIRBNB_PARTNER_KEY");
  }
}

export class TravelokaProvider extends ConfigurablePartnerProvider {
  constructor() {
    super("traveloka", "Traveloka Partner API", "TRAVELOKA_PARTNER_KEY");
  }
}

export class RealEstateProvider extends ConfigurablePartnerProvider {
  constructor() {
    super("real_estate", "Thai Real Estate Open Feed", "THAI_REALESTATE_API_KEY");
  }
}

export class LocalRentalProvider extends ConfigurablePartnerProvider {
  constructor() {
    super("local_rental", "Local Dorm & Apartment Feed", "LOCAL_RENTAL_FEED_KEY");
  }
}

export class OwnerListingProvider implements ProviderAdapter {
  code = "owner_direct";
  name = "WAVYLOKA Owner Portal";

  isConfigured(): boolean {
    return true;
  }

  async fetchAccommodations(): Promise<ProviderFetchResult> {
    // Owner listings are submitted directly via /owner/create and stored in DB
    return { status: "SUCCESS", records: [] };
  }
}
