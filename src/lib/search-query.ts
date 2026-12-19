// Query parsing for free-text accommodation search (Thai + English).

const STOPWORDS = new Set([
  "ใกล้", "แถว", "ย่าน", "ที่", "ใน", "และ", "หรือ", "ราคา", "ถูก", "near", "in", "at", "the", "a", "for", "to", "and",
  "ห้องพัก", "ที่พัก", "หา", "room", "rooms", "stay", "rent", "ให้เช่า", "เช่า",
]);

// Thai/English words that mean a property type or feature, mapped to the terms stored in data.
const SYNONYMS: Record<string, string[]> = {
  คอนโด: ["คอนโด", "condo", "คอนโดมิเนียม"],
  condo: ["condo", "คอนโด", "คอนโดมิเนียม"],
  หอ: ["หอพัก", "dormitory", "dorm"],
  หอพัก: ["หอพัก", "dormitory", "dorm"],
  dorm: ["หอพัก", "dormitory", "dorm"],
  อพาร์ตเมนต์: ["อพาร์ตเมนต์", "apartment"],
  อพาร์ทเม้นท์: ["อพาร์ตเมนต์", "apartment"],
  apartment: ["apartment", "อพาร์ตเมนต์"],
  โรงแรม: ["โรงแรม", "hotel"],
  hotel: ["hotel", "โรงแรม"],
  โฮสเทล: ["โฮสเทล", "hostel"],
  hostel: ["hostel", "โฮสเทล"],
  รีสอร์ท: ["รีสอร์ต", "resort"],
  รีสอร์ต: ["รีสอร์ต", "resort"],
  resort: ["resort", "รีสอร์ต"],
  เกสต์เฮาส์: ["เกสต์เฮาส์", "guesthouse"],
  guesthouse: ["guesthouse", "เกสต์เฮาส์"],
  บ้านเช่า: ["บ้านเช่า", "house"],
  บ้าน: ["บ้าน", "house"],
  ทาวน์โฮม: ["ทาวน์โฮม", "townhome"],
  รายวัน: ["รายวัน", "daily"],
  รายเดือน: ["รายเดือน", "monthly"],
  รายสัปดาห์: ["รายสัปดาห์", "weekly"],
  รายปี: ["รายปี", "yearly"],
};

export function tokenizeQuery(q: string): string[] {
  return q
    .normalize("NFC")
    .split(/[\s,;|/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 8);
}

export function isStopword(token: string): boolean {
  return STOPWORDS.has(token.toLowerCase());
}

export function expandToken(token: string): string[] {
  const key = token.toLowerCase();
  const terms = new Set<string>([token]);
  for (const t of SYNONYMS[key] ?? []) terms.add(t);
  return [...terms];
}

// Fields a single term is matched against (Prisma `contains`).
export function termConditions(term: string): Record<string, unknown>[] {
  return [
    { title: { contains: term } },
    { titleEn: { contains: term } },
    { description: { contains: term } },
    { type: { nameTh: { contains: term } } },
    { type: { nameEn: { contains: term } } },
    { type: { slug: { contains: term } } },
    { categories: { some: { category: { nameTh: { contains: term } } } } },
    { categories: { some: { category: { nameEn: { contains: term } } } } },
    { address: { fullAddress: { contains: term } } },
    { address: { province: { contains: term } } },
    { address: { district: { contains: term } } },
    { address: { subdistrict: { contains: term } } },
    { address: { postalCode: { contains: term } } },
    { address: { nearbyLandmark: { contains: term } } },
  ];
}

export function tokenClause(token: string): Record<string, unknown> {
  return { OR: expandToken(token).flatMap(termConditions) };
}
