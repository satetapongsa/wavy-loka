export interface NormalizedAccommodationInput {
  externalId: string;
  externalUrl: string;
  title: string;
  titleEn?: string;
  description: string;
  typeSlug: string; // hotel | hostel | guesthouse | apartment | condo | dormitory | resort | rental-room | house | townhome | serviced-apartment
  categorySlugs: string[];
  latitude: number;
  longitude: number;
  fullAddress: string;
  subdistrict?: string;
  district: string;
  province: string;
  postalCode?: string;
  nearbyLandmark?: string;
  priceAmount?: number | null;
  pricePeriod?: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
  currency?: string;
  sourceLabel: string;
  amenities?: {
    wifi?: boolean;
    airCon?: boolean;
    parking?: boolean;
    pool?: boolean;
    fitness?: boolean;
    elevator?: boolean;
    petFriendly?: boolean;
    kitchen?: boolean;
  };
  imageUrls?: string[];
  rawPayload: unknown;
}

export interface ProviderFetchResult {
  status: "SUCCESS" | "SKIPPED_NO_CREDENTIALS" | "FAILED";
  records: NormalizedAccommodationInput[];
  errorMessage?: string;
}

export interface ProviderAdapter {
  code: string;
  name: string;
  isConfigured(): boolean;
  fetchAccommodations(options?: { province?: string; limit?: number }): Promise<ProviderFetchResult>;
}
