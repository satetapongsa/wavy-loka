import { prisma } from "./prisma";

export interface GeocodePlace {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  source: string;
  kind: string;
}

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  type: string;
}

// Common Thai street / intersection / neighborhood aliases for instant, reliable resolution
const THAI_LANDMARK_ALIASES: Array<{ keywords: string[]; label: string; latitude: number; longitude: number }> = [
  { keywords: ["อโศก", "แยกอโศก", "asok", "asoke"], label: "แยกอโศก / ถนนสุขุมวิท 21, กรุงเทพมหานคร", latitude: 13.7367, longitude: 100.5603 },
  { keywords: ["สยาม", "สยามสแควร์", "siam"], label: "ย่านสยาม / ปทุมวัน, กรุงเทพมหานคร", latitude: 13.7456, longitude: 100.5341 },
  { keywords: ["ทองหล่อ", "thonglor", "thong lo"], label: "ย่านทองหล่อ (สุขุมวิท 55), กรุงเทพมหานคร", latitude: 13.7242, longitude: 100.5786 },
  { keywords: ["อารีย์", "ari"], label: "ย่านอารีย์ / พหลโยธิน, กรุงเทพมหานคร", latitude: 13.7796, longitude: 100.5446 },
  { keywords: ["สีลม", "ศาลาแดง", "silom"], label: "ถนนสีลม / แยกศาลาแดง, กรุงเทพมหานคร", latitude: 13.7285, longitude: 100.5342 },
  { keywords: ["ห้วยขวาง", "แยกห้วยขวาง", "huai khwang"], label: "แยกห้วยขวาง / ถนนรัชดาภิเษก, กรุงเทพมหานคร", latitude: 13.7785, longitude: 100.5734 },
  { keywords: ["พระราม 9", "แยกพระราม 9", "rama 9"], label: "แยกพระราม 9 / รัชดาภิเษก, กรุงเทพมหานคร", latitude: 13.7576, longitude: 100.5651 },
  { keywords: ["สามย่าน", "แยกสามย่าน", "จุฬา", "samyan"], label: "แยกสามย่าน / จุฬาลงกรณ์มหาวิทยาลัย, กรุงเทพมหานคร", latitude: 13.7327, longitude: 100.5293 },
  { keywords: ["อนุสาวรีย์", "อนุสาวรีย์ชัย", "victory monument"], label: "อนุสาวรีย์ชัยสมรภูมิ, กรุงเทพมหานคร", latitude: 13.7627, longitude: 100.5371 },
  { keywords: ["ข้าวสาร", "ถนนข้าวสาร", "khaosan"], label: "ถนนข้าวสาร / พระนคร, กรุงเทพมหานคร", latitude: 13.7589, longitude: 100.4972 },
  { keywords: ["สุขุมวิท", "sukhumvit"], label: "ถนนสุขุมวิท (ช่วงกลาง), กรุงเทพมหานคร", latitude: 13.7367, longitude: 100.5603 },
  { keywords: ["นิมมาน", "นิมมานเหมินท์", "nimman"], label: "ถนนนิมมานเหมินท์, เมืองเชียงใหม่", latitude: 18.7967, longitude: 98.9675 },
  { keywords: ["เชียงใหม่", "chiang mai", "chiangmai"], label: "อำเภอเมืองเชียงใหม่, เชียงใหม่", latitude: 18.7883, longitude: 98.9853 },
  { keywords: ["ภูเก็ต", "phuket"], label: "อำเภอเมืองภูเก็ต, ภูเก็ต", latitude: 7.8804, longitude: 98.3923 },
];

/** Local-only lookup (area aliases + transit stations). No network. */
export async function geocodeLocal(query: string): Promise<GeocodePlace[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const lower = q.toLowerCase();

  const results: GeocodePlace[] = [];

  // 1. Check Thai street / intersection / neighborhood aliases
  for (const alias of THAI_LANDMARK_ALIASES) {
    if (alias.keywords.some((kw) => lower.includes(kw) || kw.includes(lower))) {
      results.push({
        id: `alias-${alias.label}`,
        label: alias.label,
        latitude: alias.latitude,
        longitude: alias.longitude,
        source: "WAVYLOKA Area Directory",
        kind: "NEIGHBORHOOD",
      });
    }
  }

  // 2. Search Transit Stations in DB
  try {
    const stations = await prisma.transitStation.findMany({
      where: {
        OR: [{ nameTh: { contains: q } }, { nameEn: { contains: q } }, { code: { contains: q } }],
      },
      include: { line: true },
      take: 4,
    });
    for (const s of stations) {
      results.push({
        id: `station-${s.id}`,
        label: `${s.nameTh} (${s.line.nameTh})`,
        latitude: s.latitude,
        longitude: s.longitude,
        source: "WAVYLOKA Transit Database",
        kind: "TRANSIT_STATION",
      });
    }
  } catch {
    // Ignore DB errors in unit test contexts
  }

  return results;
}

/** Remote lookup via OpenStreetMap Nominatim (Thailand). */
export async function geocodeRemote(query: string): Promise<GeocodePlace[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const results: GeocodePlace[] = [];

  // 3. Query OpenStreetMap Nominatim (Thailand) for any street, intersection, district, or city
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=th&limit=5&accept-language=th,en&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "WAVYLOKA-Accommodation-Platform/1.0" },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const items = (await res.json()) as NominatimItem[];
      for (const item of items) {
        results.push({
          id: `osm-${item.place_id}`,
          label: item.display_name,
          latitude: Number(item.lat),
          longitude: Number(item.lon),
          source: "OpenStreetMap Nominatim",
          kind: item.type.toUpperCase(),
        });
      }
    }
  } catch {
    // Graceful fallback to local matches
  }

  return results;
}

export async function geocodeThailandPlace(query: string): Promise<GeocodePlace[]> {
  const local = await geocodeLocal(query);
  const remote = await geocodeRemote(query);
  return [...local, ...remote];
}
