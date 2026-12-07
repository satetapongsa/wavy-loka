"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

function EditListingInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceAmount, setPriceAmount] = useState("");
  const [availabilityStatus, setAvailabilityStatus] = useState("CONFIRMED_AVAILABLE");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/accommodations/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.accommodation) {
          setTitle(d.accommodation.title);
          setDescription(d.accommodation.description);
          setAvailabilityStatus(d.accommodation.availabilityStatus);
          if (d.accommodation.prices?.[0]) {
            setPriceAmount(String(d.accommodation.prices[0].amount));
          }
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/owner/listings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accommodationId: id,
        title,
        description,
        availabilityStatus,
        priceAmount: priceAmount ? Number(priceAmount) : undefined,
      }),
    });
    router.push("/owner");
  };

  if (loading) return <div className="p-12 text-center text-sm text-slate-500">กำลังโหลด...</div>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">แก้ไขประกาศที่พัก</h1>
      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อประกาศ</label>
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">ราคา (บาท)</label>
          <input type="number" value={priceAmount} onChange={(e) => setPriceAmount(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">สถานะห้องว่าง</label>
          <select value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="CONFIRMED_AVAILABLE">ยืนยันห้องว่าง</option>
            <option value="FULL">เต็มแล้ว</option>
            <option value="CLOSED">ปิดปรับปรุง</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">รายละเอียด</label>
          <textarea rows={4} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
        </div>
        <button type="submit" className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white">บันทึกการแก้ไข</button>
      </form>
    </div>
  );
}

export default function EditListingPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">กำลังโหลด...</div>}>
      <EditListingInner />
    </Suspense>
  );
}
