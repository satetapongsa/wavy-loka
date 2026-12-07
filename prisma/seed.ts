import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding WAVYLOKA database...");

  // 1. Accommodation Types
  const types = [
    { slug: "rental-room", nameTh: "ห้องเช่า", nameEn: "Rental Room" },
    { slug: "dormitory", nameTh: "หอพัก", nameEn: "Dormitory" },
    { slug: "apartment", nameTh: "อพาร์ตเมนต์", nameEn: "Apartment" },
    { slug: "condo", nameTh: "คอนโดมิเนียมให้เช่า", nameEn: "Condominium for Rent" },
    { slug: "hotel", nameTh: "โรงแรม", nameEn: "Hotel" },
    { slug: "hostel", nameTh: "โฮสเทล", nameEn: "Hostel" },
    { slug: "resort", nameTh: "รีสอร์ต", nameEn: "Resort" },
    { slug: "guesthouse", nameTh: "เกสต์เฮาส์", nameEn: "Guesthouse" },
    { slug: "serviced-apartment", nameTh: "เซอร์วิสอพาร์ตเมนต์", nameEn: "Serviced Apartment" },
    { slug: "house", nameTh: "บ้านเช่า", nameEn: "House for Rent" },
    { slug: "townhome", nameTh: "ทาวน์โฮมให้เช่า", nameEn: "Townhome for Rent" },
  ];

  for (const t of types) {
    await prisma.accommodationType.upsert({
      where: { slug: t.slug },
      update: t,
      create: t,
    });
  }

  // 2. All 23 Required Accommodation Categories (Section 3.1)
  const categories = [
    { slug: "rental-room", nameTh: "ห้องเช่า", nameEn: "Rental Room", groupName: "PROPERTY_TYPE", sortOrder: 1 },
    { slug: "daily", nameTh: "ห้องพักรายวัน", nameEn: "Daily Stay", groupName: "RENTAL_TERM", sortOrder: 2 },
    { slug: "weekly", nameTh: "ห้องพักรายสัปดาห์", nameEn: "Weekly Stay", groupName: "RENTAL_TERM", sortOrder: 3 },
    { slug: "monthly", nameTh: "ห้องพักรายเดือน", nameEn: "Monthly Stay", groupName: "RENTAL_TERM", sortOrder: 4 },
    { slug: "yearly", nameTh: "ห้องพักรายปี", nameEn: "Yearly Stay", groupName: "RENTAL_TERM", sortOrder: 5 },
    { slug: "dormitory", nameTh: "หอพัก", nameEn: "Dormitory", groupName: "PROPERTY_TYPE", sortOrder: 6 },
    { slug: "apartment", nameTh: "อพาร์ตเมนต์", nameEn: "Apartment", groupName: "PROPERTY_TYPE", sortOrder: 7 },
    { slug: "condo", nameTh: "คอนโดมิเนียมให้เช่า", nameEn: "Condo for Rent", groupName: "PROPERTY_TYPE", sortOrder: 8 },
    { slug: "hotel", nameTh: "โรงแรม", nameEn: "Hotel", groupName: "PROPERTY_TYPE", sortOrder: 9 },
    { slug: "hostel", nameTh: "โฮสเทล", nameEn: "Hostel", groupName: "PROPERTY_TYPE", sortOrder: 10 },
    { slug: "resort", nameTh: "รีสอร์ต", nameEn: "Resort", groupName: "PROPERTY_TYPE", sortOrder: 11 },
    { slug: "guesthouse", nameTh: "เกสต์เฮาส์", nameEn: "Guesthouse", groupName: "PROPERTY_TYPE", sortOrder: 12 },
    { slug: "serviced-apartment", nameTh: "เซอร์วิสอพาร์ตเมนต์", nameEn: "Serviced Apartment", groupName: "PROPERTY_TYPE", sortOrder: 13 },
    { slug: "house", nameTh: "บ้านเช่า", nameEn: "House for Rent", groupName: "PROPERTY_TYPE", sortOrder: 14 },
    { slug: "townhome", nameTh: "ทาวน์โฮมให้เช่า", nameEn: "Townhome for Rent", groupName: "PROPERTY_TYPE", sortOrder: 15 },
    { slug: "near-university", nameTh: "ห้องพักใกล้มหาวิทยาลัย", nameEn: "Near University", groupName: "PROXIMITY", sortOrder: 16 },
    { slug: "near-factory", nameTh: "ห้องพักใกล้โรงงาน", nameEn: "Near Industrial Zone", groupName: "PROXIMITY", sortOrder: 17 },
    { slug: "near-workplace", nameTh: "ห้องพักใกล้แหล่งงาน", nameEn: "Near Workplace", groupName: "PROXIMITY", sortOrder: 18 },
    { slug: "near-transit", nameTh: "ห้องพักใกล้สถานีรถไฟฟ้า", nameEn: "Near BTS/MRT", groupName: "PROXIMITY", sortOrder: 19 },
    { slug: "long-term", nameTh: "ที่พักระยะยาว", nameEn: "Long-Term Stay", groupName: "RENTAL_TERM", sortOrder: 20 },
    { slug: "short-term", nameTh: "ที่พักระยะสั้น", nameEn: "Short-Term Stay", groupName: "RENTAL_TERM", sortOrder: 21 },
    { slug: "budget", nameTh: "ที่พักราคาประหยัด", nameEn: "Budget Stay", groupName: "BUDGET_TIER", sortOrder: 22 },
    { slug: "premium", nameTh: "ที่พักระดับพรีเมียม", nameEn: "Premium Stay", groupName: "BUDGET_TIER", sortOrder: 23 },
  ];

  for (const c of categories) {
    await prisma.accommodationCategory.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
  }

  // 3. Data Providers (Section 4.1 & 4.2)
  const providers = [
    {
      code: "osm",
      name: "OpenStreetMap Overpass API",
      providerType: "OPEN_DATA",
      isEnabled: true,
      connectionStatus: "CONNECTED",
      baseUrl: "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
      rateLimitPerMinute: 10,
      syncFrequencyMins: 1440,
      requiresApiKey: false,
      termsNote: "ODbL 1.0 Open Data - Real hotels, hostels, guesthouses & apartments from OpenStreetMap.",
    },
    {
      code: "wikimedia_hotels",
      name: "Wikipedia & Wikimedia Commons Hotels",
      providerType: "OPEN_DATA",
      isEnabled: true,
      connectionStatus: "CONNECTED",
      baseUrl: "https://en.wikipedia.org/w/api.php",
      rateLimitPerMinute: 30,
      syncFrequencyMins: 1440,
      requiresApiKey: false,
      termsNote: "CC BY-SA Open Data - Real hotels & resorts in Thailand with verified Wikimedia Commons photographs.",
    },
    {
      code: "owner_direct",
      name: "WAVYLOKA Owner Portal",
      providerType: "OWNER_PORTAL",
      isEnabled: true,
      connectionStatus: "CONNECTED",
      rateLimitPerMinute: 120,
      syncFrequencyMins: 15,
      requiresApiKey: false,
      termsNote: "Direct verified listings submitted by property owners on WAVYLOKA.",
    },
    {
      code: "agoda",
      name: "Agoda Partner API",
      providerType: "AFFILIATE_FEED",
      isEnabled: true,
      connectionStatus: process.env.AGODA_API_KEY ? "CONNECTED" : "NOT_CONFIGURED",
      baseUrl: "https://affiliateapi7643.agoda.com/affiliateservice/lt_v1",
      requiresApiKey: true,
      envKeyName: "AGODA_API_KEY",
      termsNote: "Requires approved Agoda Affiliate Partner credentials.",
    },
    {
      code: "booking",
      name: "Booking.com Demand API",
      providerType: "PARTNER_API",
      isEnabled: true,
      connectionStatus: process.env.BOOKING_API_KEY ? "CONNECTED" : "NOT_CONFIGURED",
      baseUrl: "https://demandapi.booking.com/3.1",
      requiresApiKey: true,
      envKeyName: "BOOKING_API_KEY",
      termsNote: "Requires Booking.com Affiliate / Demand API approval.",
    },
    {
      code: "expedia",
      name: "Expedia Rapid API",
      providerType: "OFFICIAL_API",
      isEnabled: true,
      connectionStatus: process.env.EXPEDIA_API_KEY ? "CONNECTED" : "NOT_CONFIGURED",
      baseUrl: "https://api.ean.com/v3",
      requiresApiKey: true,
      envKeyName: "EXPEDIA_API_KEY",
      termsNote: "Requires Expedia Partner Solutions Rapid API key.",
    },
    {
      code: "airbnb",
      name: "Airbnb Partner Feed",
      providerType: "PARTNER_API",
      isEnabled: true,
      connectionStatus: process.env.AIRBNB_PARTNER_KEY ? "CONNECTED" : "NOT_CONFIGURED",
      requiresApiKey: true,
      envKeyName: "AIRBNB_PARTNER_KEY",
      termsNote: "Requires official Airbnb Partner integration approval.",
    },
    {
      code: "traveloka",
      name: "Traveloka Partner API",
      providerType: "PARTNER_API",
      isEnabled: true,
      connectionStatus: process.env.TRAVELOKA_PARTNER_KEY ? "CONNECTED" : "NOT_CONFIGURED",
      requiresApiKey: true,
      envKeyName: "TRAVELOKA_PARTNER_KEY",
      termsNote: "Requires Traveloka Affiliate/Partner API credentials.",
    },
    {
      code: "real_estate",
      name: "Thai Real Estate Open Feed",
      providerType: "AFFILIATE_FEED",
      isEnabled: true,
      connectionStatus: process.env.THAI_REALESTATE_API_KEY ? "CONNECTED" : "NOT_CONFIGURED",
      requiresApiKey: true,
      envKeyName: "THAI_REALESTATE_API_KEY",
      termsNote: "Licensed property & condo feed for Thailand.",
    },
    {
      code: "local_rental",
      name: "Local Dorm & Apartment Feed",
      providerType: "PARTNER_API",
      isEnabled: true,
      connectionStatus: "NOT_CONFIGURED",
      requiresApiKey: true,
      envKeyName: "LOCAL_RENTAL_FEED_KEY",
      termsNote: "Regional dormitory and apartment partner feed.",
    },
  ];

  for (const p of providers) {
    await prisma.accommodationProvider.upsert({
      where: { code: p.code },
      update: p,
      create: p,
    });
  }

  // 4. Real Bangkok Transit Lines & Stations (BTS, MRT, ARL, SRT)
  const transitLinesData = [
    {
      code: "BTS_SUKHUMVIT",
      nameTh: "รถไฟฟ้า BTS สายสุขุมวิท",
      nameEn: "BTS Sukhumvit Line",
      operator: "BTS",
      transitType: "SKYTRAIN",
      colorHex: "#64B947",
      stations: [
        { code: "N8", nameTh: "หมอชิต", nameEn: "Mo Chit", latitude: 13.8023, longitude: 100.5537, sequenceOrder: 1, isInterchange: true, interchangeGroup: "CHATUCHAK" },
        { code: "N5", nameTh: "อารีย์", nameEn: "Ari", latitude: 13.7796, longitude: 100.5446, sequenceOrder: 2, isInterchange: false },
        { code: "N3", nameTh: "อนุสาวรีย์ชัยสมรภูมิ", nameEn: "Victory Monument", latitude: 13.7627, longitude: 100.5371, sequenceOrder: 3, isInterchange: false },
        { code: "N2", nameTh: "พญาไท", nameEn: "Phaya Thai", latitude: 13.7567, longitude: 100.5338, sequenceOrder: 4, isInterchange: true, interchangeGroup: "PHAYA_THAI" },
        { code: "CEN", nameTh: "สยาม", nameEn: "Siam", latitude: 13.7456, longitude: 100.5341, sequenceOrder: 5, isInterchange: true, interchangeGroup: "SIAM" },
        { code: "E1", nameTh: "ชิดลม", nameEn: "Chit Lom", latitude: 13.7441, longitude: 100.5430, sequenceOrder: 6, isInterchange: false },
        { code: "E4", nameTh: "อโศก", nameEn: "Asok", latitude: 13.7367, longitude: 100.5603, sequenceOrder: 7, isInterchange: true, interchangeGroup: "ASOK" },
        { code: "E5", nameTh: "พร้อมพงษ์", nameEn: "Phrom Phong", latitude: 13.7305, longitude: 100.5698, sequenceOrder: 8, isInterchange: false },
        { code: "E6", nameTh: "ทองหล่อ", nameEn: "Thong Lo", latitude: 13.7242, longitude: 100.5786, sequenceOrder: 9, isInterchange: false },
        { code: "E9", nameTh: "อ่อนนุช", nameEn: "On Nut", latitude: 13.7058, longitude: 100.6011, sequenceOrder: 10, isInterchange: false },
        { code: "E13", nameTh: "อุดมสุข", nameEn: "Udom Suk", latitude: 13.6801, longitude: 100.6096, sequenceOrder: 11, isInterchange: false },
      ],
    },
    {
      code: "BTS_SILOM",
      nameTh: "รถไฟฟ้า BTS สายสีลม",
      nameEn: "BTS Silom Line",
      operator: "BTS",
      transitType: "SKYTRAIN",
      colorHex: "#008266",
      stations: [
        { code: "W1", nameTh: "สนามกีฬาแห่งชาติ", nameEn: "National Stadium", latitude: 13.7465, longitude: 100.5290, sequenceOrder: 1, isInterchange: false },
        { code: "CEN_S", nameTh: "สยาม", nameEn: "Siam", latitude: 13.7456, longitude: 100.5341, sequenceOrder: 2, isInterchange: true, interchangeGroup: "SIAM" },
        { code: "S2", nameTh: "ศาลาแดง", nameEn: "Sala Daeng", latitude: 13.7285, longitude: 100.5342, sequenceOrder: 3, isInterchange: true, interchangeGroup: "SILOM" },
        { code: "S3", nameTh: "ช่องนนทรี", nameEn: "Chong Nonsi", latitude: 13.7238, longitude: 100.5295, sequenceOrder: 4, isInterchange: false },
        { code: "S6", nameTh: "สะพานตากสิน", nameEn: "Saphan Taksin", latitude: 13.7188, longitude: 100.5142, sequenceOrder: 5, isInterchange: false },
        { code: "S8", nameTh: "วงเวียนใหญ่", nameEn: "Wongwian Yai", latitude: 13.7209, longitude: 100.4953, sequenceOrder: 6, isInterchange: false },
      ],
    },
    {
      code: "MRT_BLUE",
      nameTh: "รถไฟฟ้า MRT สายสีน้ำเงิน",
      nameEn: "MRT Blue Line",
      operator: "BEM",
      transitType: "SUBWAY",
      colorHex: "#1E4B9A",
      stations: [
        { code: "BL11", nameTh: "บางซื่อ", nameEn: "Bang Sue", latitude: 13.8027, longitude: 100.5393, sequenceOrder: 1, isInterchange: true, interchangeGroup: "BANG_SUE" },
        { code: "BL13", nameTh: "สวนจตุจักร", nameEn: "Chatuchak Park", latitude: 13.8024, longitude: 100.5535, sequenceOrder: 2, isInterchange: true, interchangeGroup: "CHATUCHAK" },
        { code: "BL14", nameTh: "พหลโยธิน", nameEn: "Phahon Yothin", latitude: 13.8126, longitude: 100.5612, sequenceOrder: 3, isInterchange: false },
        { code: "BL18", nameTh: "ห้วยขวาง", nameEn: "Huai Khwang", latitude: 13.7785, longitude: 100.5734, sequenceOrder: 4, isInterchange: false },
        { code: "BL19", nameTh: "ศูนย์วัฒนธรรมแห่งประเทศไทย", nameEn: "Thailand Cultural Centre", latitude: 13.7656, longitude: 100.5702, sequenceOrder: 5, isInterchange: false },
        { code: "BL20", nameTh: "พระราม 9", nameEn: "Phra Ram 9", latitude: 13.7576, longitude: 100.5651, sequenceOrder: 6, isInterchange: false },
        { code: "BL21", nameTh: "เพชรบุรี", nameEn: "Phetchaburi", latitude: 13.7486, longitude: 100.5632, sequenceOrder: 7, isInterchange: true, interchangeGroup: "MAKKASAN" },
        { code: "BL22", nameTh: "สุขุมวิท", nameEn: "Sukhumvit", latitude: 13.7376, longitude: 100.5612, sequenceOrder: 8, isInterchange: true, interchangeGroup: "ASOK" },
        { code: "BL26", nameTh: "สีลม", nameEn: "Si Lom", latitude: 13.7294, longitude: 100.5367, sequenceOrder: 9, isInterchange: true, interchangeGroup: "SILOM" },
        { code: "BL27", nameTh: "สามย่าน", nameEn: "Sam Yan", latitude: 13.7327, longitude: 100.5293, sequenceOrder: 10, isInterchange: false },
      ],
    },
    {
      code: "ARL",
      nameTh: "แอร์พอร์ต เรล ลิงก์",
      nameEn: "Airport Rail Link",
      operator: "SRTET",
      transitType: "AIRPORT_RAIL",
      colorHex: "#A81E2C",
      stations: [
        { code: "A8", nameTh: "พญาไท", nameEn: "Phaya Thai", latitude: 13.7568, longitude: 100.5349, sequenceOrder: 1, isInterchange: true, interchangeGroup: "PHAYA_THAI" },
        { code: "A6", nameTh: "มักกะสัน", nameEn: "Makkasan", latitude: 13.7510, longitude: 100.5613, sequenceOrder: 2, isInterchange: true, interchangeGroup: "MAKKASAN" },
        { code: "A5", nameTh: "รามคำแหง", nameEn: "Ramkhamhaeng", latitude: 13.7429, longitude: 100.5999, sequenceOrder: 3, isInterchange: false },
        { code: "A1", nameTh: "สุวรรณภูมิ", nameEn: "Suvarnabhumi", latitude: 13.6980, longitude: 100.7524, sequenceOrder: 4, isInterchange: false },
      ],
    },
    {
      code: "SRT_DARK_RED",
      nameTh: "รถไฟชานเมืองสายสีแดงเข้ม",
      nameEn: "SRT Dark Red Line",
      operator: "SRT",
      transitType: "COMMUTER_RAIL",
      colorHex: "#8B0000",
      stations: [
        { code: "RN01", nameTh: "กรุงเทพอภิวัฒน์", nameEn: "Krung Thep Aphiwat", latitude: 13.8038, longitude: 100.5403, sequenceOrder: 1, isInterchange: true, interchangeGroup: "BANG_SUE" },
        { code: "RN06", nameTh: "หลักสี่", nameEn: "Lak Si", latitude: 13.8861, longitude: 100.5789, sequenceOrder: 2, isInterchange: false },
        { code: "RN08", nameTh: "ดอนเมือง", nameEn: "Don Mueang", latitude: 13.9194, longitude: 100.5998, sequenceOrder: 3, isInterchange: false },
        { code: "RN10", nameTh: "รังสิต", nameEn: "Rangsit", latitude: 13.9901, longitude: 100.6020, sequenceOrder: 4, isInterchange: false },
      ],
    },
  ];

  for (const line of transitLinesData) {
    const { stations, ...lineInfo } = line;
    const savedLine = await prisma.transitLine.upsert({
      where: { code: lineInfo.code },
      update: lineInfo,
      create: lineInfo,
    });
    for (const st of stations) {
      await prisma.transitStation.upsert({
        where: { lineId_code: { lineId: savedLine.id, code: st.code } },
        update: { ...st, lineId: savedLine.id },
        create: { ...st, lineId: savedLine.id },
      });
    }
  }

  // 5. Admin Roles & Permissions (RBAC)
  const roles = [
    {
      code: "SUPER_ADMIN",
      name: "Super Administrator",
      description: "Full access to all system modules, providers, users, and security logs.",
      permissions: ["MANAGE_PROVIDERS", "MODERATE_LISTINGS", "MANAGE_USERS", "VIEW_LOGS", "SYSTEM_CONFIG", "MANAGE_BOOKINGS"],
    },
    {
      code: "EDITOR",
      name: "Content & Category Editor",
      description: "Manage categories, SEO settings, and verify listing content.",
      permissions: ["MODERATE_LISTINGS", "SYSTEM_CONFIG"],
    },
    {
      code: "MODERATOR",
      name: "Trust & Safety Moderator",
      description: "Review pending listings, handle user reports, and moderate reviews.",
      permissions: ["MODERATE_LISTINGS", "VIEW_LOGS"],
    },
    {
      code: "SUPPORT",
      name: "Customer Support",
      description: "Assist users and owners with inquiries and bookings.",
      permissions: ["MANAGE_BOOKINGS", "VIEW_LOGS"],
    },
  ];

  for (const r of roles) {
    const role = await prisma.adminRole.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: { code: r.code, name: r.name, description: r.description },
    });
    for (const action of r.permissions) {
      await prisma.adminPermission.upsert({
        where: { roleId_action: { roleId: role.id, action } },
        update: {},
        create: { roleId: role.id, action },
      });
    }
  }

  // 6. Demo Sandbox Accommodations (STRICTLY marked isDemo = true, sourceType = "DEMO_SAMPLE")
  // Never mixed with live data; clearly badged in UI as "ข้อมูลตัวอย่าง (Demo)".
  const demoSamples = [
    {
      slug: "demo-asok-residence-monthly",
      title: "[Demo] อโศก โมเดิร์น เรสซิเดนซ์ (ห้องพักรายเดือนใกล้ BTS อโศก)",
      titleEn: "[Demo] Asok Modern Residence",
      description: "ตัวอย่างข้อมูลห้องพักรายเดือนสำหรับทดสอบระบบค้นหา ตัวกรอง และคำนวณเส้นทาง BTS อโศก / MRT สุขุมวิท",
      typeSlug: "apartment",
      categorySlugs: ["monthly", "apartment", "near-transit", "near-workplace", "long-term"],
      bedrooms: 1,
      bathrooms: 1,
      areaSqm: 28,
      maxGuests: 2,
      minContractMonths: 6,
      depositMonths: 2,
      advanceMonths: 1,
      periodType: "MONTHLY",
      amount: 3900,
      fullAddress: "ซอยสุขุมวิท 21 (อโศก), แขวงคลองเตยเหนือ, เขตวัฒนา, กรุงเทพมหานคร 10110",
      subdistrict: "คลองเตยเหนือ",
      district: "วัฒนา",
      province: "กรุงเทพมหานคร",
      postalCode: "10110",
      nearbyLandmark: "BTS อโศก / MRT สุขุมวิท",
      latitude: 13.7392,
      longitude: 100.5621,
      amenities: { furnished: true, airCon: true, waterHeater: true, wifi: true, security: true, cctv: true, elevator: true },
    },
    {
      slug: "demo-huai-khwang-dorm",
      title: "[Demo] หอพักสบายใจ ห้วยขวาง ใกล้ MRT",
      titleEn: "[Demo] Sabaijai Dormitory Huai Khwang",
      description: "ตัวอย่างหอพักนักศึกษาและคนทำงาน ใกล้ MRT ห้วยขวาง พร้อมเฟอร์นิเจอร์และ Wi-Fi",
      typeSlug: "dormitory",
      categorySlugs: ["monthly", "dormitory", "near-transit", "budget", "near-workplace"],
      bedrooms: 1,
      bathrooms: 1,
      areaSqm: 22,
      maxGuests: 2,
      minContractMonths: 3,
      depositMonths: 1,
      advanceMonths: 1,
      periodType: "MONTHLY",
      amount: 3500,
      fullAddress: "ถนนประชาราษฎร์บำเพ็ญ, แขวงห้วยขวาง, เขตห้วยขวาง, กรุงเทพมหานคร 10310",
      subdistrict: "ห้วยขวาง",
      district: "ห้วยขวาง",
      province: "กรุงเทพมหานคร",
      postalCode: "10310",
      nearbyLandmark: "MRT ห้วยขวาง",
      latitude: 13.7798,
      longitude: 100.5762,
      amenities: { furnished: true, airCon: true, waterHeater: true, wifi: true, cctv: true, washingMachine: true },
    },
    {
      slug: "demo-samyan-student-condo",
      title: "[Demo] สามย่าน สตูดิโอ คอนโด ใกล้มหาวิทยาลัย",
      titleEn: "[Demo] Samyan Student Studio Condo",
      description: "ตัวอย่างคอนโดให้เช่าใกล้มหาวิทยาลัยและ MRT สามย่าน เดินทางสะดวก มีฟิตเนสและสระว่ายน้ำ",
      typeSlug: "condo",
      categorySlugs: ["monthly", "yearly", "condo", "near-university", "near-transit", "premium"],
      bedrooms: 1,
      bathrooms: 1,
      areaSqm: 34,
      maxGuests: 2,
      minContractMonths: 12,
      depositMonths: 2,
      advanceMonths: 1,
      periodType: "MONTHLY",
      amount: 14500,
      fullAddress: "ถนนพระรามที่ 4, แขวงวังใหม่, เขตปทุมวัน, กรุงเทพมหานคร 10330",
      subdistrict: "วังใหม่",
      district: "ปทุมวัน",
      province: "กรุงเทพมหานคร",
      postalCode: "10330",
      nearbyLandmark: "MRT สามย่าน / จุฬาลงกรณ์มหาวิทยาลัย",
      latitude: 13.7335,
      longitude: 100.5284,
      amenities: { furnished: true, airCon: true, waterHeater: true, wifi: true, parking: true, elevator: true, fitness: true, pool: true, security: true, cctv: true, kitchen: true, balcony: true },
    },
    {
      slug: "demo-chiangmai-nimman-hostel",
      title: "[Demo] นิมมาน กรีน โฮสเทล เชียงใหม่ (รายวัน)",
      titleEn: "[Demo] Nimman Green Hostel Chiang Mai",
      description: "ตัวอย่างที่พักรายวันสำหรับนักท่องเที่ยวและคนทำงานระยะสั้น ย่านนิมมานเหมินท์ เชียงใหม่",
      typeSlug: "hostel",
      categorySlugs: ["daily", "weekly", "hostel", "short-term", "budget"],
      bedrooms: 1,
      bathrooms: 1,
      areaSqm: 18,
      maxGuests: 2,
      periodType: "DAILY",
      amount: 650,
      fullAddress: "ถนนนิมมานเหมินท์ ซอย 9, ตำบลสุเทพ, อำเภอเมืองเชียงใหม่, เชียงใหม่ 50200",
      subdistrict: "สุเทพ",
      district: "เมืองเชียงใหม่",
      province: "เชียงใหม่",
      postalCode: "50200",
      nearbyLandmark: "ถนนนิมมานเหมินท์ / มหาวิทยาลัยเชียงใหม่",
      latitude: 18.7967,
      longitude: 98.9675,
      amenities: { furnished: true, airCon: true, waterHeater: true, wifi: true, cctv: true },
    },
  ];

  for (const d of demoSamples) {
    const type = await prisma.accommodationType.findUnique({ where: { slug: d.typeSlug } });
    if (!type) continue;

    const existing = await prisma.accommodation.findUnique({ where: { slug: d.slug } });
    if (existing) continue;

    const acc = await prisma.accommodation.create({
      data: {
        slug: d.slug,
        title: d.title,
        titleEn: d.titleEn,
        description: d.description,
        typeId: type.id,
        bedrooms: d.bedrooms,
        bathrooms: d.bathrooms,
        areaSqm: d.areaSqm,
        maxGuests: d.maxGuests,
        minContractMonths: d.minContractMonths ?? null,
        depositMonths: d.depositMonths ?? null,
        advanceMonths: d.advanceMonths ?? null,
        isDemo: true,
        sourceType: "DEMO_SAMPLE",
        dataFreshness: "DEMO",
        verificationStatus: "VERIFIED",
        availabilityStatus: "UNCONFIRMED_EXTERNAL",
        lastSyncedAt: new Date(),
        address: {
          create: {
            fullAddress: d.fullAddress,
            subdistrict: d.subdistrict,
            district: d.district,
            province: d.province,
            postalCode: d.postalCode,
            nearbyLandmark: d.nearbyLandmark,
          },
        },
        coordinate: {
          create: {
            latitude: d.latitude,
            longitude: d.longitude,
          },
        },
        amenities: {
          create: d.amenities,
        },
        prices: {
          create: {
            periodType: d.periodType,
            amount: d.amount,
            currency: "THB",
            sourceLabel: "Demo Sample Data (ไม่ใช่ราคาจริง)",
            isDemo: true,
          },
        },
      },
    });

    for (const cSlug of d.categorySlugs) {
      const cat = await prisma.accommodationCategory.findUnique({ where: { slug: cSlug } });
      if (cat) {
        await prisma.accommodationCategoryMapping.create({
          data: { accommodationId: acc.id, categoryId: cat.id },
        });
      }
    }
  }

  // Ensure demo sample listings have illustrative Wikimedia Commons photos (explicitly marked Demo)
  const demoPhotoMap: Record<string, string> = {
    "demo-asok-residence-monthly": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Sukhumvit_Road_at_Asok_Intersection%2C_Bangkok.jpg/800px-Sukhumvit_Road_at_Asok_Intersection%2C_Bangkok.jpg",
    "demo-huai-khwang-dorm": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Bangkok_Skytrain_BTS_train.jpg/800px-Bangkok_Skytrain_BTS_train.jpg",
    "demo-samyan-student-condo": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Samyan_Mitrtown_2019.jpg/800px-Samyan_Mitrtown_2019.jpg",
    "demo-chiangmai-nimman-hostel": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/Nimmanhaemin_Road%2C_Chiang_Mai.jpg/800px-Nimmanhaemin_Road%2C_Chiang_Mai.jpg",
  };
  for (const [slug, url] of Object.entries(demoPhotoMap)) {
    const acc = await prisma.accommodation.findUnique({ where: { slug }, include: { images: true } });
    if (acc && acc.images.length === 0) {
      await prisma.accommodationImage.create({
        data: {
          accommodationId: acc.id,
          url,
          isCover: true,
          isRealPhoto: false,
          licenseInfo: "Wikimedia Commons (CC BY-SA) — ภาพประกอบตัวอย่าง Demo",
          sortOrder: 0,
        },
      });
    }
  }

  // 7. Default System Settings
  const settings = [
    { key: "site_name", value: "WAVYLOKA", category: "GENERAL" },
    { key: "tagline", value: "Find Your Stay. Find Your Way.", category: "GENERAL" },
    { key: "default_language", value: "th", category: "GENERAL" },
    { key: "default_currency", value: "THB", category: "GENERAL" },
    { key: "show_demo_data_by_default", value: "true", category: "GENERAL" },
  ];
  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: s,
      create: s,
    });
  }

  console.log("WAVYLOKA seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
