"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { formatTHB } from "@/lib/i18n";
import { Building, CalendarCheck, Eye, PlusCircle, Edit3, PauseCircle, PlayCircle } from "lucide-react";

interface OwnerListingRow {
  id: string;
  listingStatus: string;
  accommodation: {
    id: string;
    slug: string;
    title: string;
    viewCount: number;
    verificationStatus: string;
    availabilityStatus: string;
    type: { nameTh: string };
    prices: Array<{ amount: number; periodType: string }>;
  };
}

export default function OwnerDashboardPage() {
  const { user } = useApp();
  const [listings, setListings] = useState<OwnerListingRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadListings = () => {
    fetch("/api/owner/listings")
      .then((r) => (r.ok ? r.json() : { listings: [] }))
      .then((d) => setListings(d.listings || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadListings();
    else setLoading(false);
  }, [user]);

  const toggleStatus = async (accommodationId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "PAUSED" ? "PUBLISHED" : "PAUSED";
    await fetch("/api/owner/listings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accommodationId, listingStatus: nextStatus }),
    });
    loadListings();
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl p-12 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900">ระบบสำหรับเจ้าของที่พัก / ผู้ประกอบการ</h1>
        <p className="text-xs text-slate-500">กรุณาเข้าสู่ระบบหรือสมัครบัญชีผู้ประกอบการเพื่อลงประกาศที่พัก</p>
        <Link href="/auth/login" className="inline-block rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white">
          เข้าสู่ระบบ
        </Link>
      </div>
    );
  }

  const totalViews = listings.reduce((acc, l) => acc + l.accommodation.viewCount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Building className="h-6 w-6 text-teal-600" />
            Owner Dashboard — จัดการประกาศที่พัก
          </h1>
          <p className="text-xs text-slate-500">สร้าง แก้ไข ปิดประกาศ และติดตามสถิติการเข้าชม</p>
        </div>
        <div className="flex gap-2">
          <Link href="/owner/bookings" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700">
            <CalendarCheck className="h-4 w-4 text-teal-600" />
            จัดการคำขอจอง
          </Link>
          <Link href="/owner/create" className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700">
            <PlusCircle className="h-4 w-4" />
            เพิ่มประกาศใหม่
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">ประกาศทั้งหมดของคุณ</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{listings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">ยอดเข้าชมรวม</p>
          <p className="mt-1 text-2xl font-extrabold text-teal-700">{totalViews}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">รอผู้ดูแลระบบตรวจสอบ</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">
            {listings.filter((l) => l.accommodation.verificationStatus === "PENDING_REVIEW").length}
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">กำลังโหลดประกาศของคุณ...</p>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
          <p className="font-bold text-slate-800">คุณยังไม่มีประกาศที่พักในระบบ</p>
          <Link href="/owner/create" className="inline-block rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white">
            สร้างประกาศแรกของคุณ
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((row) => (
            <div key={row.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/accommodation/${row.accommodation.slug}`} className="font-bold text-slate-900 hover:text-teal-700">
                    {row.accommodation.title}
                  </Link>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {row.accommodation.type.nameTh}
                  </span>
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    row.accommodation.verificationStatus === "VERIFIED"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}>
                    {row.accommodation.verificationStatus}
                  </span>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                  <span>
                    ราคา: {row.accommodation.prices[0] ? formatTHB(row.accommodation.prices[0].amount) : "-"}
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" /> {row.accommodation.viewCount} ครั้ง
                  </span>
                  <span>สถานะ: {row.listingStatus}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/owner/edit/${row.accommodation.id}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" /> แก้ไข
                </Link>
                <button
                  type="button"
                  onClick={() => toggleStatus(row.accommodation.id, row.listingStatus)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {row.listingStatus === "PAUSED" ? (
                    <>
                      <PlayCircle className="h-3.5 w-3.5 text-emerald-600" /> เปิดประกาศ
                    </>
                  ) : (
                    <>
                      <PauseCircle className="h-3.5 w-3.5 text-amber-600" /> พักประกาศ
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
