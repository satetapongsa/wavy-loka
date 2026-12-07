"use client";

import { useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";

interface BookingRow {
  id: string;
  checkInDate: string;
  guestsCount: number;
  status: string;
  note?: string | null;
  accommodation: { id: string; slug: string; title: string };
  user?: { name: string; email: string };
}

export default function BookingsPage() {
  const [myBookings, setMyBookings] = useState<BookingRow[]>([]);
  const [ownerBookings, setOwnerBookings] = useState<BookingRow[]>([]);

  const load = () => {
    fetch("/api/owner/bookings")
      .then((r) => (r.ok ? r.json() : { myBookings: [], ownerBookings: [] }))
      .then((d) => {
        setMyBookings(d.myBookings || []);
        setOwnerBookings(d.ownerBookings || []);
      });
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (bookingId: string, status: string) => {
    await fetch("/api/owner/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, status }),
    });
    load();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <CalendarCheck className="h-6 w-6 text-teal-600" />
        จัดการคำขอจองและนัดหมาย
      </h1>

      {ownerBookings.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold text-slate-800">คำขอที่ส่งมายังที่พักของคุณ</h2>
          {ownerBookings.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
              <div>
                <p className="font-bold text-slate-900">{b.accommodation.title}</p>
                <p className="text-slate-500">
                  ผู้ติดต่อ: {b.user?.name} ({b.user?.email}) • เข้าพัก {new Date(b.checkInDate).toLocaleDateString("th-TH")} • สถานะ: {b.status}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => updateStatus(b.id, "CONFIRMED")} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white">ยืนยัน</button>
                <button type="button" onClick={() => updateStatus(b.id, "CANCELLED")} className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white">ยกเลิก</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-bold text-slate-800">ประวัติคำขอของคุณ</h2>
        {myBookings.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">ยังไม่มีรายการจอง</p>
        ) : (
          myBookings.map((b) => (
            <div key={b.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-xs">
              <div>
                <p className="font-bold text-slate-900">{b.accommodation.title}</p>
                <p className="text-slate-500">วันที่ {new Date(b.checkInDate).toLocaleDateString("th-TH")} • สถานะ: {b.status}</p>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
