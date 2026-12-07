"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { InteractiveMap } from "@/components/InteractiveMap";
import { PlusCircle, Upload, X, Loader2 } from "lucide-react";

export default function CreateListingPage() {
  const router = useRouter();
  const { user } = useApp();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [typeSlug, setTypeSlug] = useState("apartment");
  const [periodType, setPeriodType] = useState<"MONTHLY" | "DAILY" | "WEEKLY" | "YEARLY">("MONTHLY");
  const [priceAmount, setPriceAmount] = useState("");
  const [bedrooms, setBedrooms] = useState("1");
  const [bathrooms, setBathrooms] = useState("1");
  const [areaSqm, setAreaSqm] = useState("");
  const [minContractMonths, setMinContractMonths] = useState("6");
  const [depositMonths, setDepositMonths] = useState("2");
  const [fullAddress, setFullAddress] = useState("");
  const [district, setDistrict] = useState("");
  const [province, setProvince] = useState("กรุงเทพมหานคร");
  const [postalCode, setPostalCode] = useState("");
  const [latitude, setLatitude] = useState(13.7563);
  const [longitude, setLongitude] = useState(100.5018);
  const [imageUrl, setImageUrl] = useState("");
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [amenities, setAmenities] = useState<Record<string, boolean>>({
    furnished: true,
    airCon: true,
    wifi: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl p-12 text-center space-y-3">
        <p className="font-bold text-slate-900">กรุณาเข้าสู่ระบบก่อนลงประกาศที่พัก</p>
        <Link href="/auth/login" className="inline-block rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white">เข้าสู่ระบบ</Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/owner/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          typeSlug,
          categorySlugs: [typeSlug, periodType.toLowerCase()],
          periodType,
          priceAmount: Number(priceAmount),
          bedrooms: Number(bedrooms || 1),
          bathrooms: Number(bathrooms || 1),
          areaSqm: areaSqm ? Number(areaSqm) : undefined,
          minContractMonths: minContractMonths ? Number(minContractMonths) : undefined,
          depositMonths: depositMonths ? Number(depositMonths) : undefined,
          fullAddress,
          district,
          province,
          postalCode,
          latitude,
          longitude,
          imageUrl,
          imageUrls: uploadedUrls,
          amenities,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ไม่สามารถสร้างประกาศได้");
      } else {
        router.push("/owner");
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการส่งข้อมูล");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <PlusCircle className="h-6 w-6 text-teal-600" />
        ลงประกาศที่พักใหม่
      </h1>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อประกาศที่พัก *</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ประเภทที่พัก *</label>
            <select value={typeSlug} onChange={(e) => setTypeSlug(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="apartment">อพาร์ตเมนต์</option>
              <option value="dormitory">หอพัก</option>
              <option value="condo">คอนโดมิเนียมให้เช่า</option>
              <option value="rental-room">ห้องเช่า</option>
              <option value="hotel">โรงแรม</option>
              <option value="hostel">โฮสเทล</option>
              <option value="resort">รีสอร์ต</option>
              <option value="guesthouse">เกสต์เฮาส์</option>
              <option value="serviced-apartment">เซอร์วิสอพาร์ตเมนต์</option>
              <option value="house">บ้านเช่า</option>
              <option value="townhome">ทาวน์โฮมให้เช่า</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">รูปแบบราคา *</label>
              <select value={periodType} onChange={(e) => setPeriodType(e.target.value as "MONTHLY" | "DAILY")} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                <option value="MONTHLY">รายเดือน</option>
                <option value="DAILY">รายวัน</option>
                <option value="WEEKLY">รายสัปดาห์</option>
                <option value="YEARLY">รายปี</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ราคา (บาท) *</label>
              <input type="number" required min={1} value={priceAmount} onChange={(e) => setPriceAmount(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">รายละเอียดที่พัก *</label>
            <textarea rows={4} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ห้องนอน / ห้องน้ำ / ขนาด (ตร.ม.)</label>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" placeholder="นอน" value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs" />
              <input type="number" placeholder="น้ำ" value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs" />
              <input type="number" placeholder="ตร.ม." value={areaSqm} onChange={(e) => setAreaSqm(e.target.value)} className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">สัญญาขั้นต่ำ (เดือน) / มัดจำ (เดือน)</label>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" placeholder="สัญญา" value={minContractMonths} onChange={(e) => setMinContractMonths(e.target.value)} className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs" />
              <input type="number" placeholder="มัดจำ" value={depositMonths} onChange={(e) => setDepositMonths(e.target.value)} className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs" />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">ที่อยู่เต็ม *</label>
            <input type="text" required value={fullAddress} onChange={(e) => setFullAddress(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">เขต / อำเภอ *</label>
            <input type="text" required value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">จังหวัด *</label>
              <input type="text" required value={province} onChange={(e) => setProvince(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">รหัสไปรษณีย์</label>
              <input type="text" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="sm:col-span-2 space-y-3">
            <label className="block text-xs font-semibold text-slate-700">อัปโหลดรูปภาพจริงของที่พัก (JPG, PNG, WebP ไม่เกิน 5MB/รูป)</label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2.5 text-xs font-semibold text-orange-800 hover:bg-orange-100">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                <span>{uploading ? "กำลังอัปโหลด..." : "เลือกไฟล์รูปภาพจากเครื่อง"}</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length === 0) return;
                    setUploading(true);
                    setError(null);
                    try {
                      for (const file of files) {
                        const fd = new FormData();
                        fd.append("file", file);
                        const res = await fetch("/api/upload", { method: "POST", body: fd });
                        const data = await res.json();
                        if (!res.ok) {
                          setError(data.error || "อัปโหลดไม่สำเร็จ");
                        } else if (data.url) {
                          setUploadedUrls((prev) => [...prev, data.url]);
                        }
                      }
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
              <input
                type="url"
                placeholder="หรือวางลิงก์รูปภาพ (https://...)"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 min-w-[220px] rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            {uploadedUrls.length > 0 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {uploadedUrls.map((url, idx) => (
                  <div key={url} className="relative overflow-hidden rounded-xl border border-slate-200 aspect-square bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Upload ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setUploadedUrls((prev) => prev.filter((u) => u !== url))}
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-rose-600"
                      title="ลบรูป"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Amenities */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700">สิ่งอำนวยความสะดวก</span>
          <div className="flex flex-wrap gap-3 text-xs">
            {[
              ["furnished", "เฟอร์นิเจอร์"],
              ["airCon", "แอร์"],
              ["waterHeater", "เครื่องทำน้ำอุ่น"],
              ["wifi", "Wi-Fi"],
              ["parking", "ที่จอดรถ"],
              ["elevator", "ลิฟต์"],
              ["fitness", "ฟิตเนส"],
              ["pool", "สระว่ายน้ำ"],
              ["security", "รปภ."],
              ["cctv", "CCTV"],
              ["petFriendly", "เลี้ยงสัตว์ได้"],
              ["kitchen", "ครัว"],
              ["washingMachine", "เครื่องซักผ้า"],
              ["balcony", "ระเบียง"],
            ].map(([k, label]) => (
              <label key={k} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(amenities[k])}
                  onChange={(e) => setAmenities((p) => ({ ...p, [k]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* Map Pin */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700">
            ปักหมุดตำแหน่งที่พักบนแผนที่ (คลิกบนแผนที่เพื่อเปลี่ยนพิกัด: {latitude.toFixed(5)}, {longitude.toFixed(5)})
          </span>
          <InteractiveMap
            center={[latitude, longitude]}
            zoom={13}
            accommodations={[{ id: "pin", slug: "#", title: title || "ตำแหน่งที่พัก", latitude, longitude }]}
            heightClass="h-[300px]"
            onMapClick={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />
        </div>

        {error && <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? "กำลังบันทึกประกาศ..." : "ส่งประกาศเพื่อตรวจสอบและเผยแพร่"}
        </button>
      </form>
    </div>
  );
}
