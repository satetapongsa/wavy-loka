import { NormalizedAccommodationInput, ProviderAdapter, ProviderFetchResult } from "./types";

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const THAILAND_AREAS: Record<string, { bbox: string; province: string; districtFallback: string }> = {
  bangkok: { bbox: "13.68,100.48,13.83,100.62", province: "กรุงเทพมหานคร", districtFallback: "กรุงเทพมหานคร" },
  chiangmai: { bbox: "18.75,98.94,18.83,99.02", province: "เชียงใหม่", districtFallback: "เมืองเชียงใหม่" },
  phuket: { bbox: "7.85,98.28,7.94,98.41", province: "ภูเก็ต", districtFallback: "เมืองภูเก็ต" },
};

function mapOsmTourismToType(tourismTag?: string): { typeSlug: string; categorySlugs: string[] } {
  switch (tourismTag) {
    case "hostel":
      return { typeSlug: "hostel", categorySlugs: ["hostel", "daily", "short-term", "budget"] };
    case "guest_house":
      return { typeSlug: "guesthouse", categorySlugs: ["guesthouse", "daily", "short-term"] };
    case "apartment":
      return { typeSlug: "apartment", categorySlugs: ["apartment", "monthly", "short-term", "long-term"] };
    case "resort":
      return { typeSlug: "resort", categorySlugs: ["resort", "daily", "short-term"] };
    default:
      return { typeSlug: "hotel", categorySlugs: ["hotel", "daily", "short-term"] };
  }
}

export class OpenStreetMapProvider implements ProviderAdapter {
  code = "osm";
  name = "OpenStreetMap Overpass API";

  isConfigured(): boolean {
    return true; // Open Data API, no API key required
  }

  async fetchAccommodations(options?: { province?: string; limit?: number }): Promise<ProviderFetchResult> {
    const areaKey = (options?.province || "bangkok").toLowerCase();
    const area = THAILAND_AREAS[areaKey] ?? THAILAND_AREAS.bangkok;
    const limit = Math.min(options?.limit ?? 40, 80);

    const overpassQuery = `
      [out:json][timeout:20];
      (
        node["tourism"~"^(hotel|hostel|guest_house|apartment|resort)$"]["name"](${area.bbox});
        way["tourism"~"^(hotel|hostel|guest_house|apartment|resort)$"]["name"](${area.bbox});
      );
      out center ${limit};
    `.trim();

    const endpoints = [
      "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
    ];

    try {
      let data: { elements?: OverpassElement[] } | null = null;
      let lastError = "Failed to connect to Overpass API";

      for (const endpoint of endpoints) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 18000);
          const candidate = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              "User-Agent": "WAVYLOKA-Accommodation-Platform/1.0",
            },
            body: `data=${encodeURIComponent(overpassQuery)}`,
            signal: controller.signal,
          });
          clearTimeout(timeout);
          const contentType = candidate.headers.get("content-type") || "";
          if (candidate.ok && contentType.includes("json")) {
            data = (await candidate.json()) as { elements?: OverpassElement[] };
            break;
          }
          lastError = `Overpass API (${endpoint}) returned HTTP ${candidate.status} (${contentType})`;
        } catch (e) {
          lastError = e instanceof Error ? e.message : String(e);
        }
      }

      if (!data) {
        return {
          status: "FAILED",
          records: [],
          errorMessage: lastError,
        };
      }

      const elements = data.elements ?? [];

      const records: NormalizedAccommodationInput[] = [];
      for (const el of elements) {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        const tags = el.tags ?? {};
        const name = tags["name:th"] || tags.name || tags["name:en"];
        if (!lat || !lon || !name) continue;

        const { typeSlug, categorySlugs } = mapOsmTourismToType(tags.tourism);
        const street = tags["addr:street"] || "";
        const housenumber = tags["addr:housenumber"] || "";
        const subdistrict = tags["addr:subdistrict"] || "";
        const district = tags["addr:district"] || tags["addr:city"] || area.districtFallback;
        const province = tags["addr:province"] || area.province;
        const postalCode = tags["addr:postcode"] || undefined;

        const fullAddress =
          [housenumber, street, subdistrict, district, province, postalCode].filter(Boolean).join(", ") ||
          `${district}, ${province} (พิกัดจาก OpenStreetMap)`;

        const osmUrl = `https://www.openstreetmap.org/${el.type}/${el.id}`;
        const website = tags.website || tags["contact:website"] || osmUrl;

        const imageUrls: string[] = [];
        if (tags.image && tags.image.startsWith("http")) {
          imageUrls.push(tags.image);
        } else if (tags.wikimedia_commons && tags.wikimedia_commons.startsWith("File:")) {
          const fileName = tags.wikimedia_commons.replace(/^File:/, "").replace(/\s+/g, "_");
          imageUrls.push(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=900`);
        }

        records.push({
          externalId: `${el.type}:${el.id}`,
          externalUrl: website,
          title: name,
          titleEn: tags["name:en"] || undefined,
          description:
            tags.description ||
            `ข้อมูลที่พักจริงจากฐานข้อมูลเปิด OpenStreetMap (ODbL) ประเภท ${tags.tourism || "hotel"} ในพื้นที่ ${district}, ${province}${tags.website ? ` | เว็บไซต์: ${tags.website}` : ""}`,
          typeSlug,
          categorySlugs,
          latitude: lat,
          longitude: lon,
          fullAddress,
          subdistrict: subdistrict || undefined,
          district,
          province,
          postalCode,
          priceAmount: null, // OSM does not provide live prices — never fabricate!
          sourceLabel: "OpenStreetMap (ODbL)",
          imageUrls,
          amenities: {
            wifi: tags.internet_access === "wlan" || tags.internet_access === "yes",
            airCon: tags.air_conditioning === "yes",
            parking: tags.parking === "yes",
            pool: tags.swimming_pool === "yes",
          },
          rawPayload: el,
        });
      }

      return {
        status: "SUCCESS",
        records,
      };
    } catch (err) {
      return {
        status: "FAILED",
        records: [],
        errorMessage: err instanceof Error ? err.message : "Failed to connect to OpenStreetMap Overpass API",
      };
    }
  }
}
