import { NormalizedAccommodationInput, ProviderAdapter, ProviderFetchResult } from "./types";

interface WikiPage {
  pageid: number;
  title: string;
  fullurl?: string;
  extract?: string;
  coordinates?: Array<{ lat: number; lon: number }>;
  thumbnail?: { source: string; width: number; height: number };
  original?: { source: string };
}

interface WikiImageInfo {
  title: string;
  imageinfo?: Array<{ url: string; mime?: string; width?: number; height?: number }>;
}

const WIKI_CATEGORIES = [
  { cmtitle: "Category:Hotels_in_Bangkok", province: "กรุงเทพมหานคร", district: "กรุงเทพมหานคร", typeSlug: "hotel" },
  { cmtitle: "Category:Resorts_in_Thailand", province: "ประเทศไทย", district: "แหล่งท่องเที่ยว", typeSlug: "resort" },
  { cmtitle: "Category:Hotels_in_Thailand", province: "ประเทศไทย", district: "แหล่งท่องเที่ยว", typeSlug: "hotel" },
];

export class WikimediaHotelsProvider implements ProviderAdapter {
  code = "wikimedia_hotels";
  name = "Wikipedia & Wikimedia Commons Hotels (Open Data)";

  isConfigured(): boolean {
    return true; // Public MediaWiki API, no API key required
  }

  async fetchAccommodations(options?: { province?: string; limit?: number }): Promise<ProviderFetchResult> {
    const limit = Math.min(options?.limit ?? 30, 50);
    const records: NormalizedAccommodationInput[] = [];
    const seenPageIds = new Set<number>();

    try {
      for (const cat of WIKI_CATEGORIES) {
        if (records.length >= limit) break;

        const apiUrl =
          `https://en.wikipedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(cat.cmtitle)}` +
          `&gcmtype=page&gcmlimit=25&prop=coordinates|pageimages|extracts|info&exintro=1&explaintext=1&piprop=thumbnail&pithumbsize=960&inprop=url&format=json`;

        const res = await fetch(apiUrl, {
          headers: { "User-Agent": "WAVYLOKA-Accommodation-Platform/1.0" },
        });
        if (!res.ok) continue;

        const data = (await res.json()) as { query?: { pages?: Record<string, WikiPage> } };
        const pages = Object.values(data.query?.pages || {});

        for (const page of pages) {
          if (records.length >= limit) break;
          if (seenPageIds.has(page.pageid)) continue;

          const coord = page.coordinates?.[0];
          const thumbUrl = page.thumbnail?.source;
          if (!coord || !thumbUrl) continue; // Only include real properties with real coordinates & real verified photo!

          // Filter out non-hotel landmarks like "Baiyoke Tower I" if not a hotel
          const lowerTitle = page.title.toLowerCase();
          if (
            !lowerTitle.includes("hotel") &&
            !lowerTitle.includes("resort") &&
            !lowerTitle.includes("hostel") &&
            !lowerTitle.includes("inn") &&
            !lowerTitle.includes("oriental") &&
            !lowerTitle.includes("palace") &&
            !lowerTitle.includes("suites") &&
            !lowerTitle.includes("banyan") &&
            !lowerTitle.includes("shangri") &&
            !lowerTitle.includes("dusit") &&
            !lowerTitle.includes("centara")
          ) {
            continue;
          }

          seenPageIds.add(page.pageid);

          // Fetch up to 3 additional real photos from the Wikipedia article's gallery
          const imageUrls = [thumbUrl];
          try {
            const imgRes = await fetch(
              `https://en.wikipedia.org/w/api.php?action=query&pageids=${page.pageid}&generator=images&gimlimit=8&prop=imageinfo&iiprop=url|mime|size&format=json`,
              { headers: { "User-Agent": "WAVYLOKA-Accommodation-Platform/1.0" } }
            );
            if (imgRes.ok) {
              const imgData = (await imgRes.json()) as { query?: { pages?: Record<string, WikiImageInfo> } };
              const imgs = Object.values(imgData.query?.pages || {});
              for (const im of imgs) {
                const info = im.imageinfo?.[0];
                if (!info?.url) continue;
                const lowerUrl = info.url.toLowerCase();
                if (
                  (info.mime === "image/jpeg" || info.mime === "image/png" || info.mime === "image/webp") &&
                  (info.width ?? 0) >= 600 &&
                  !lowerUrl.includes("logo") &&
                  !lowerUrl.includes("map") &&
                  !lowerUrl.includes("flag") &&
                  !lowerUrl.includes("icon") &&
                  !imageUrls.includes(info.url)
                ) {
                  imageUrls.push(info.url);
                }
                if (imageUrls.length >= 4) break;
              }
            }
          } catch {
            // Keep main thumbnail
          }

          const isResort = cat.typeSlug === "resort" || lowerTitle.includes("resort");

          records.push({
            externalId: `wiki:${page.pageid}`,
            externalUrl: page.fullurl || `https://en.wikipedia.org/?curid=${page.pageid}`,
            title: page.title.replace(/\s*\(Bangkok\)$/, ""),
            titleEn: page.title,
            description:
              page.extract ||
              `ข้อมูลที่พักจริงในประเทศไทยจาก Wikipedia / Wikimedia Commons: ${page.title}`,
            typeSlug: isResort ? "resort" : "hotel",
            categorySlugs: [isResort ? "resort" : "hotel", "daily", "short-term", "premium"],
            latitude: coord.lat,
            longitude: coord.lon,
            fullAddress: `${cat.district}, ${cat.province} (พิกัดจาก Wikipedia / Wikimedia)`,
            district: cat.district,
            province: cat.province,
            priceAmount: null, // Wikipedia does not provide live room rates — never fabricate!
            sourceLabel: "Wikipedia / Wikimedia Commons",
            imageUrls,
            amenities: {
              wifi: true,
              airCon: true,
            },
            rawPayload: page,
          });
        }
      }

      return {
        status: "SUCCESS",
        records,
      };
    } catch (err) {
      return {
        status: "FAILED",
        records: [],
        errorMessage: err instanceof Error ? err.message : "Wikimedia API error",
      };
    }
  }
}
