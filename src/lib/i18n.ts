export type Language = "th" | "en";

export function formatTHB(amount: number | null | undefined, lang: Language = "th"): string {
  if (amount === null || amount === undefined) {
    return lang === "th" ? "ยังไม่ระบุราคาจากแหล่งข้อมูล" : "Price not provided by source";
  }
  return new Intl.NumberFormat(lang === "th" ? "th-TH" : "en-US", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const PERIOD_LABELS: Record<string, { th: string; en: string }> = {
  DAILY: { th: "/ วัน", en: "/ night" },
  WEEKLY: { th: "/ สัปดาห์", en: "/ week" },
  MONTHLY: { th: "/ เดือน", en: "/ month" },
  YEARLY: { th: "/ ปี", en: "/ year" },
};

export const SOURCE_TYPE_LABELS: Record<string, { th: string; en: string }> = {
  OPEN_DATA_OSM: { th: "OpenStreetMap (ข้อมูลจริง)", en: "OpenStreetMap (Live Open Data)" },
  OFFICIAL_API: { th: "Open Data / Partner API", en: "Open Data / Partner API" },
  OWNER_SUBMITTED: { th: "เจ้าของประกาศโดยตรง", en: "Owner Direct" },
  DEMO_SAMPLE: { th: "ข้อมูลตัวอย่าง (Demo)", en: "Demo Sample Data" },
};

export const AVAILABILITY_LABELS: Record<string, { th: string; en: string }> = {
  CONFIRMED_AVAILABLE: { th: "ยืนยันห้องว่าง", en: "Confirmed Available" },
  UNCONFIRMED_EXTERNAL: { th: "ยังไม่สามารถยืนยันห้องว่างแบบเรียลไทม์ได้", en: "Real-time availability unconfirmed" },
  FULL: { th: "เต็มแล้ว", en: "Full / Sold Out" },
  CLOSED: { th: "ปิดชั่วคราว", en: "Temporarily Closed" },
};

export const UI_TEXT = {
  th: {
    navSearch: "ค้นหาที่พัก",
    navNearby: "ใกล้ฉัน",
    navTransit: "แผนที่รถไฟฟ้า",
    navRoutes: "วางแผนเดินทาง",
    navCompare: "เปรียบเทียบ",
    navListProperty: "ลงประกาศที่พัก",
    signIn: "เข้าสู่ระบบ",
    register: "สมัครสมาชิก",
    heroBadge: "WAVYLOKA — แพลตฟอร์มค้นหาที่พักและวางแผนการเดินทางที่โปร่งใส",
    heroTitle: "ค้นหาที่พักที่ใช่ ใกล้คุณ ในราคาที่ต้องการ",
    heroSubtitle:
      "รวมห้องเช่า หอพัก อพาร์ตเมนต์ คอนโด โรงแรม และโฮสเทลจากหลายแหล่งข้อมูล พร้อมคำนวณระยะทางจริงและเส้นทางรถไฟฟ้า BTS / MRT / ARL / SRT ในระบบเดียว",
    searchPlaceholder: "ค้นหาชื่อสถานที่, จังหวัด, เขต, สถานีรถไฟฟ้า, มหาวิทยาลัย, รหัสไปรษณีย์...",
    allPeriods: "ทุกช่วงเวลา",
    monthly: "รายเดือน",
    daily: "รายวัน",
    maxBudget: "งบสูงสุด (฿)",
    nearMe: "ใกล้ฉัน",
    searchBtn: "ค้นหา",
    categoriesTitle: "หมวดหมู่ที่พักทั้งหมด",
    categoriesSubtitle: "เลือกประเภทที่พัก ระยะเวลาเช่า หรือทำเลใกล้รถไฟฟ้าและสถานศึกษา",
    viewAll: "ดูทั้งหมด",
    recommendedTitle: "แนะนำที่พักสำหรับคุณ",
    recommendedSubtitle: "คัดกรองตามทำเล ความใกล้สถานีรถไฟฟ้า ความโปร่งใสของแหล่งข้อมูล และความครบถ้วนของข้อมูล",
    featuredTitle: "ที่พักข้อมูลครบ (ราคา • ทำเล • รูปภาพ) และรายการล่าสุด",
    featuredSubtitle: "จัดเรียงที่พักที่มีข้อมูลราคา ทำเล และรูปภาพครบถ้วนขึ้นด้านบนก่อน พร้อมระบุแหล่งที่มาอย่างชัดเจน",
    viewDetail: "ดูรายละเอียด",
    noPrice: "ยังไม่ระบุราคาจากแหล่งข้อมูลต้นทาง",
    noPhoto: "ไม่มีภาพถ่ายจากแหล่งข้อมูลต้นทาง",
    lightMode: "โหมดสว่าง",
    darkMode: "โหมดมืด",
  },
  en: {
    navSearch: "Search",
    navNearby: "Nearby",
    navTransit: "Transit Map",
    navRoutes: "Route Planner",
    navCompare: "Compare",
    navListProperty: "List Property",
    signIn: "Sign In",
    register: "Register",
    heroBadge: "WAVYLOKA — Transparent Accommodation & Transit Intelligence",
    heroTitle: "Find Your Stay. Find Your Way.",
    heroSubtitle:
      "Discover rental rooms, dorms, apartments, condos, hotels, and hostels across multiple verified sources with real BTS / MRT / ARL / SRT route planning.",
    searchPlaceholder: "Search location, province, district, BTS/MRT station, university, postal code...",
    allPeriods: "All Periods",
    monthly: "Monthly",
    daily: "Daily",
    maxBudget: "Max Budget (฿)",
    nearMe: "Near Me",
    searchBtn: "Search",
    categoriesTitle: "All Accommodation Categories",
    categoriesSubtitle: "Filter by property type, rental term, or proximity to transit and universities",
    viewAll: "View All",
    recommendedTitle: "Recommended For You",
    recommendedSubtitle: "Ranked by location, transit proximity, data completeness, and verified sources",
    featuredTitle: "Complete Listings (Price • Location • Photos) & Latest Stays",
    featuredSubtitle: "Listings with complete price, location, and photo details are prioritized at the top",
    viewDetail: "View Details",
    noPrice: "Price not provided by source",
    noPhoto: "No photo provided by source",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
  },
} as const;
