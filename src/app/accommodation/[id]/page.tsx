"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { InteractiveMap } from "@/components/InteractiveMap";
import { TotalCostCalculator } from "@/components/TotalCostCalculator";
import { AVAILABILITY_LABELS, formatTHB, PERIOD_LABELS, SOURCE_TYPE_LABELS } from "@/lib/i18n";
import { formatDistance } from "@/lib/geo";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Flag,
  GitCompare,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Send,
  Star,
  TrainFront,
} from "lucide-react";

interface AccommodationDetail {
  id: string;
  slug: string;
  title: string;
  titleEn?: string | null;
  description: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  areaSqm?: number | null;
  maxGuests?: number | null;
  minContractMonths?: number | null;
  depositMonths?: number | null;
  advanceMonths?: number | null;
  waterIncluded: boolean;
  electricityIncluded: boolean;
  readyToMoveIn: boolean;
  isDemo: boolean;
  sourceType: string;
  dataFreshness: string;
  verificationStatus: string;
  availabilityStatus: string;
  primarySourceUrl?: string | null;
  lastSyncedAt?: string | null;
  updatedAt: string;
  type: { nameTh: string; nameEn: string };
  address?: {
    fullAddress: string;
    district: string;
    province: string;
    postalCode?: string | null;
    nearbyLandmark?: string | null;
  } | null;
  coordinate?: { latitude: number; longitude: number } | null;
  images: Array<{ id: string; url: string; caption?: string | null }>;
  amenities?: Record<string, boolean | string> | null;
  prices: Array<{
    id: string;
    periodType: string;
    amount: number;
    sourceLabel: string;
    sourceUrl?: string | null;
    lastVerifiedAt: string;
  }>;
  sourceRecords: Array<{
    id: string;
    externalUrl: string;
    sourceTitle: string;
    lastSyncedAt: string;
    provider: { name: string; code: string };
  }>;
  ownerListing?: {
    owner: {
      businessName: string;
      contactPhone?: string | null;
      contactEmail?: string | null;
      lineId?: string | null;
      verificationStatus: string;
    };
  } | null;
  reviews?: Array<{
    id: string;
    authorName: string;
    rating: number;
    comment: string;
    sourceName: string;
    isVerified: boolean;
    createdAt: string;
  }>;
}

interface NearbyStation {
  id: string;
  code: string;
  nameTh: string;
  lineNameTh: string;
  colorHex: string;
  distanceMeters: number;
  latitude: number;
  longitude: number;
}

function AccommodationDetailInner() {
  const { id } = useParams<{ id: string }>();
  const { language, location, favoriteIds, toggleFavorite, compareIds, toggleCompare, recordRecentlyViewed } = useApp();

  const [acc, setAcc] = useState<AccommodationDetail | null>(null);
  const [nearbyStations, setNearbyStations] = useState<NearbyStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [contactBody, setContactBody] = useState("");
  const [contactStatus, setContactStatus] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("WRONG_PRICE");
  const [reportDetails, setReportDetails] = useState("");
  const [showReport, setShowReport] = useState(false);
  const [reportStatus, setReportStatus] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/accommodations/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.accommodation) {
          setAcc(data.accommodation);
          setNearbyStations(data.nearbyStations || []);
          recordRecentlyViewed(data.accommodation.id);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="mx-auto max-w-6xl p-12 text-center text-sm text-slate-500">กำลังโหลดข้อมูลที่พัก...</div>;
  }

  if (!acc) {
    return (
      <div className="mx-auto max-w-4xl p-12 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900">ไม่พบข้อมูลที่พัก</h1>
        <Link href="/search" className="inline-block rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white">
          กลับไปหน้าค้นหา
        </Link>
      </div>
    );
  }

  const isFav = favoriteIds.includes(acc.id);
  const isCompare = compareIds.includes(acc.id);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accommodationId: acc.id,
        subject: `สอบถามข้อมูล: ${acc.title}`,
        body: contactBody,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setContactStatus("ส่งข้อความถึงผู้ประกอบการ/ผู้ดูแลระบบเรียบร้อยแล้ว");
      setContactBody("");
    } else {
      setContactStatus(data.error || "ไม่สามารถส่งข้อความได้");
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accommodationId: acc.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      setReportStatus("ส่งรายงานประกาศเรียบร้อยแล้ว ทีมงานจะตรวจสอบโดยเร็ว");
      setShowReport(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accommodationId: acc.id,
        rating: reviewRating,
        comment: reviewComment,
      }),
    });
    const data = await res.json();
    if (res.ok && data.review) {
      setAcc((prev) => (prev ? { ...prev, reviews: [data.review, ...(prev.reviews || [])] } : prev));
      setReviewComment("");
      setReviewMsg("บันทึกรีวิวของคุณเรียบร้อยแล้ว");
    } else {
      setReviewMsg(data.error || "ไม่สามารถบันทึกรีวิวได้");
    }
  };

  const amenityLabels: Array<[string, string]> = [
    ["furnished", "เฟอร์นิเจอร์ครบ"],
    ["airCon", "เครื่องปรับอากาศ"],
    ["waterHeater", "เครื่องทำน้ำอุ่น"],
    ["wifi", "Wi-Fi"],
    ["parking", "ที่จอดรถ"],
    ["elevator", "ลิฟต์"],
    ["fitness", "ฟิตเนส"],
    ["pool", "สระว่ายน้ำ"],
    ["security", "รปภ. 24 ชม."],
    ["cctv", "กล้องวงจรปิด CCTV"],
    ["petFriendly", "อนุญาตสัตว์เลี้ยง"],
    ["kitchen", "มีห้องครัว"],
    ["washingMachine", "มีเครื่องซักผ้า"],
    ["balcony", "มีระเบียง"],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Data Transparency Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-xs ${
          acc.isDemo
            ? "border-amber-200 bg-amber-50 text-amber-900"
            : "border-emerald-200 bg-emerald-50 text-emerald-900"
        }`}
      >
        <div className="flex items-center gap-2">
          {acc.isDemo ? <AlertTriangle className="h-4 w-4 text-amber-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
          <span>
            <strong>แหล่งที่มา:</strong> {SOURCE_TYPE_LABELS[acc.sourceType]?.[language] || acc.sourceType} |{" "}
            <strong>สถานะห้องว่าง:</strong> {AVAILABILITY_LABELS[acc.availabilityStatus]?.[language] || acc.availabilityStatus} |{" "}
            <strong>อัปเดตล่าสุด:</strong> {new Date(acc.lastSyncedAt || acc.updatedAt).toLocaleString("th-TH")}
          </span>
        </div>
        {acc.primarySourceUrl && (
          <a
            href={acc.primarySourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold underline"
          >
            ดูข้อมูลจากเว็บไซต์ต้นทาง <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <span className="inline-block rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 mb-2">
            {acc.type.nameTh} ({acc.type.nameEn})
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{acc.title}</h1>
          {acc.address && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
              <MapPin className="h-4 w-4 text-teal-600 shrink-0" />
              {acc.address.fullAddress}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => toggleFavorite(acc.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold ${
              isFav ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
            {isFav ? "บันทึกแล้ว" : "รายการโปรด"}
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(acc.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold ${
              isCompare ? "border-teal-500 bg-teal-50 text-teal-800" : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <GitCompare className="h-4 w-4" />
            {isCompare ? "อยู่ในตารางเปรียบเทียบ" : "เปรียบเทียบ"}
          </button>
          <button
            type="button"
            onClick={() => setShowReport(!showReport)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-600"
          >
            <Flag className="h-3.5 w-3.5" />
            รายงาน
          </button>
        </div>
      </div>

      {reportStatus && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{reportStatus}</div>
      )}

      {showReport && (
        <form onSubmit={handleReport} className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 space-y-3">
          <h3 className="text-sm font-bold text-rose-900">รายงานประกาศที่น่าสงสัยหรือข้อมูลไม่ถูกต้อง</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs"
            >
              <option value="WRONG_PRICE">ราคาไม่ตรงความจริง</option>
              <option value="WRONG_LOCATION">พิกัดแผนที่ไม่ถูกต้อง</option>
              <option value="FAKE_LISTING">สงสัยว่าเป็นประกาศปลอม</option>
              <option value="SCAM">พฤติกรรมเข้าข่ายหลอกลวง</option>
              <option value="OTHER">อื่น ๆ</option>
            </select>
            <input
              type="text"
              placeholder="รายละเอียดเพิ่มเติม..."
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs"
            />
          </div>
          <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white">
            ส่งรายงาน
          </button>
        </form>
      )}

      {/* Gallery */}
      {acc.images.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {acc.images.map((img) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={img.id} src={img.url} alt={img.caption || acc.title} className="h-64 w-full rounded-2xl object-cover" />
          ))}
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-100 text-slate-500">
          <div className="text-center space-y-1">
            <Building2 className="mx-auto h-8 w-8 opacity-60" />
            <p className="text-xs">แหล่งข้อมูลต้นทางยังไม่มีรูปภาพที่อนุญาตให้นำมาแสดง</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Main Content */}
        <div className="lg:col-span-2 space-y-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">รายละเอียดที่พัก</h2>
            <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">{acc.description}</p>

            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-slate-400">ห้องนอน</span>
                <span className="font-bold text-slate-900">{acc.bedrooms ?? "ไม่ระบุ"}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-slate-400">ห้องน้ำ</span>
                <span className="font-bold text-slate-900">{acc.bathrooms ?? "ไม่ระบุ"}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-slate-400">ขนาดพื้นที่</span>
                <span className="font-bold text-slate-900">{acc.areaSqm ? `${acc.areaSqm} ตร.ม.` : "ไม่ระบุ"}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="block text-slate-400">สัญญาขั้นต่ำ</span>
                <span className="font-bold text-slate-900">
                  {acc.minContractMonths ? `${acc.minContractMonths} เดือน` : "ไม่ระบุ"}
                </span>
              </div>
            </div>
          </section>

          {/* Amenities */}
          {acc.amenities && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">สิ่งอำนวยความสะดวก</h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 text-xs">
                {amenityLabels.map(([key, label]) => {
                  const has = Boolean(acc.amenities?.[key]);
                  return (
                    <div
                      key={key}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 ${
                        has ? "bg-teal-50 text-teal-900 font-medium" : "bg-slate-50 text-slate-400 line-through"
                      }`}
                    >
                      <CheckCircle2 className={`h-3.5 w-3.5 ${has ? "text-teal-600" : "text-slate-300"}`} />
                      {label}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Multi-Provider Price Comparison Table */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">เปรียบเทียบราคาจากแต่ละแหล่งข้อมูล</h2>
            {acc.prices.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">แหล่งข้อมูล</th>
                      <th className="py-2 pr-4">รูปแบบ</th>
                      <th className="py-2 pr-4">ราคา</th>
                      <th className="py-2">ตรวจสอบล่าสุด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {acc.prices.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 font-semibold text-slate-800">{p.sourceLabel}</td>
                        <td className="py-3 pr-4">{PERIOD_LABELS[p.periodType]?.th || p.periodType}</td>
                        <td className="py-3 pr-4 font-bold text-teal-700">{formatTHB(p.amount)}</td>
                        <td className="py-3 text-slate-500">{new Date(p.lastVerifiedAt).toLocaleDateString("th-TH")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                แหล่งข้อมูลต้นทางยังไม่ได้ระบุราคา กรุณาตรวจสอบราคาและห้องว่างโดยตรงที่เว็บไซต์ต้นทาง
              </p>
            )}
          </section>

          {/* Location Map & Nearest Transit Stations */}
          {acc.coordinate && (
            <>
              <TotalCostCalculator
                accommodationId={acc.id}
                accommodationTitle={acc.title}
                destLat={acc.coordinate.latitude}
                destLng={acc.coordinate.longitude}
                initialMonthlyRent={acc.prices.find((p) => p.periodType === "MONTHLY")?.amount ?? acc.prices[0]?.amount ?? null}
              />
              <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">ตำแหน่งบนแผนที่และขนส่งสาธารณะใกล้เคียง</h2>
                <Link
                  href={`/routes?destLat=${acc.coordinate.latitude}&destLng=${acc.coordinate.longitude}&destName=${encodeURIComponent(acc.title)}&accId=${acc.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  วางแผนเดินทางจากตำแหน่งฉัน
                </Link>
              </div>

              <InteractiveMap
                center={[acc.coordinate.latitude, acc.coordinate.longitude]}
                zoom={14}
                userLocation={location}
                accommodations={[
                  {
                    id: acc.id,
                    slug: acc.slug,
                    title: acc.title,
                    latitude: acc.coordinate.latitude,
                    longitude: acc.coordinate.longitude,
                    isDemo: acc.isDemo,
                  },
                ]}
                stations={nearbyStations}
                heightClass="h-[340px]"
              />

              {nearbyStations.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h3 className="text-xs font-semibold text-slate-700">สถานีรถไฟฟ้าใกล้เคียง (ระยะทางเส้นตรง)</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {nearbyStations.map((st) => (
                      <div key={st.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                        <div className="flex items-center gap-2">
                          <TrainFront className="h-4 w-4" style={{ color: st.colorHex }} />
                          <div>
                            <p className="font-semibold text-slate-900">{st.nameTh}</p>
                            <p className="text-[11px] text-slate-500">{st.lineNameTh}</p>
                          </div>
                        </div>
                        <span className="font-semibold text-slate-700">{formatDistance(st.distanceMeters)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
            </>
          )}

          {/* Verified Reviews Section */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-zinc-900 dark:text-zinc-100">
                <Star className="h-5 w-5 text-orange-500" />
                รีวิวจากผู้ใช้งานจริง ({acc.reviews?.length || 0})
              </h2>
            </div>

            <form onSubmit={handleSubmitReview} className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-3 dark:border-zinc-700 dark:bg-zinc-800/60">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">ให้คะแนน:</span>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <option value={5}>5 ดาว - ดีเยี่ยม</option>
                  <option value={4}>4 ดาว - ดีมาก</option>
                  <option value={3}>3 ดาว - ปานกลาง</option>
                  <option value={2}>2 ดาว - พอใช้</option>
                  <option value={1}>1 ดาว - ควรปรับปรุง</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="แชร์ประสบการณ์จริงของคุณเกี่ยวกับที่พัก ทำเล และการเดินทาง..."
                className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <div className="flex items-center gap-3">
                <button type="submit" className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700">
                  ส่งรีวิว
                </button>
                {reviewMsg && <span className="text-xs text-orange-700 dark:text-orange-300">{reviewMsg}</span>}
              </div>
            </form>

            {(!acc.reviews || acc.reviews.length === 0) ? (
              <p className="text-xs text-zinc-500">
                ยังไม่มีรีวิวจากผู้ใช้งานจริงสำหรับที่พักนี้ (WAVYLOKA ไม่สร้างรีวิวปลอม)
              </p>
            ) : (
              <div className="space-y-3">
                {acc.reviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-zinc-100 p-4 text-xs space-y-1.5 dark:border-zinc-800">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">{rev.authorName}</span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-0.5 font-bold text-orange-700 dark:bg-orange-950/50 dark:text-orange-300">
                        <Star className="h-3 w-3 fill-current" /> {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-zinc-700 dark:text-zinc-300">{rev.comment}</p>
                    <p className="text-[11px] text-zinc-400">
                      แหล่งที่มา: {rev.sourceName} • {new Date(rev.createdAt).toLocaleDateString("th-TH")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Contact & Booking */}
        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">ติดต่อ / ดำเนินการต่อ</h2>

            {acc.ownerListing?.owner && (
              <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-1.5">
                <p className="font-bold text-slate-900">{acc.ownerListing.owner.businessName}</p>
                {acc.ownerListing.owner.contactPhone && (
                  <p className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="h-3.5 w-3.5 text-teal-600" />
                    {acc.ownerListing.owner.contactPhone}
                  </p>
                )}
                {acc.ownerListing.owner.lineId && <p className="text-slate-600">LINE: {acc.ownerListing.owner.lineId}</p>}
              </div>
            )}

            {acc.primarySourceUrl && (
              <a
                href={acc.primarySourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700"
              >
                จองกับเว็บไซต์ต้นทาง <ExternalLink className="h-4 w-4" />
              </a>
            )}

            <form onSubmit={handleSendMessage} className="space-y-3 pt-2 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-700">ส่งข้อความสอบถามผ่านระบบ</label>
              <textarea
                rows={4}
                required
                value={contactBody}
                onChange={(e) => setContactBody(e.target.value)}
                placeholder="สอบถามห้องว่าง นัดดูห้อง หรือสอบถามเงื่อนไขสัญญา..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                <Send className="h-3.5 w-3.5" />
                ส่งข้อความสอบถาม
              </button>
              {contactStatus && <p className="text-xs text-teal-700">{contactStatus}</p>}
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function AccommodationDetailPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">กำลังโหลดข้อมูลที่พัก...</div>}>
      <AccommodationDetailInner />
    </Suspense>
  );
}
