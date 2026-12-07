"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { User, Shield, MapPin, Save } from "lucide-react";

export default function ProfilePage() {
  const { user, refreshUser, location, clearLocation } = useApp();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [lineId, setLineId] = useState("");
  const [occupation, setOccupation] = useState("");
  const [defaultBudgetMax, setDefaultBudgetMax] = useState("");
  const [maxCommuteMinutes, setMaxCommuteMinutes] = useState("45");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      const u = user as unknown as {
        profile?: { phone?: string; lineId?: string; occupation?: string };
        preferences?: { defaultBudgetMax?: number; maxCommuteMinutes?: number };
      };
      setPhone(u.profile?.phone || "");
      setLineId(u.profile?.lineId || "");
      setOccupation(u.profile?.occupation || "");
      if (u.preferences?.defaultBudgetMax) setDefaultBudgetMax(String(u.preferences.defaultBudgetMax));
      if (u.preferences?.maxCommuteMinutes) setMaxCommuteMinutes(String(u.preferences.maxCommuteMinutes));
    }
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl p-12 text-center space-y-3">
        <p className="font-bold text-slate-800">กรุณาเข้าสู่ระบบเพื่อจัดการโปรไฟล์</p>
        <Link href="/auth/login" className="inline-block rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white">
          เข้าสู่ระบบ
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        lineId,
        occupation,
        defaultBudgetMax: defaultBudgetMax ? Number(defaultBudgetMax) : null,
        maxCommuteMinutes: Number(maxCommuteMinutes || 45),
      }),
    });
    if (res.ok) {
      await refreshUser();
      setStatusMsg("บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว");
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <User className="h-6 w-6 text-teal-600" />
            โปรไฟล์และการตั้งค่าส่วนตัว
          </h1>
          <p className="text-xs text-slate-500">{user.email} • สิทธิ์: {user.role}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link href="/wishlist" className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50">รายการโปรด</Link>
          <Link href="/messages" className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50">กล่องข้อความ</Link>
          <Link href="/saved-searches" className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50">การค้นหาที่บันทึกไว้</Link>
          <Link href="/history" className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium hover:bg-slate-50">ประวัติการค้นหา</Link>
          <Link href="/owner" className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 font-semibold text-teal-800">Owner Dashboard</Link>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อ-นามสกุล</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">เบอร์โทรศัพท์</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">LINE ID</label>
            <input type="text" value={lineId} onChange={(e) => setLineId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">กลุ่มผู้ใช้งาน</label>
            <select value={occupation} onChange={(e) => setOccupation(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="">ไม่ระบุ</option>
              <option value="STUDENT">นักเรียน / นักศึกษา</option>
              <option value="OFFICE_WORKER">พนักงานออฟฟิศ</option>
              <option value="TRAVELER">นักท่องเที่ยว</option>
              <option value="REMOTE_WORKER">Remote Worker</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">งบประมาณแนะนำสูงสุด (บาท/เดือน)</label>
            <input type="number" value={defaultBudgetMax} onChange={(e) => setDefaultBudgetMax(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ระยะเวลาเดินทางสูงสุดที่ต้องการ (นาที)</label>
            <input type="number" value={maxCommuteMinutes} onChange={(e) => setMaxCommuteMinutes(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
        </div>

        {statusMsg && <p className="text-xs font-medium text-emerald-700">{statusMsg}</p>}

        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-700">
          <Save className="h-4 w-4" />
          บันทึกการเปลี่ยนแปลง
        </button>
      </form>

      {/* PDPA Location Privacy Control */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-sm text-slate-900">
          <Shield className="h-4 w-4 text-teal-600" />
          ความเป็นส่วนตัวและการจัดการตำแหน่ง (PDPA)
        </h2>
        <p className="text-xs text-slate-600">
          {location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-teal-600" />
              ตำแหน่งล่าสุด: {location.label} ({location.latitude.toFixed(4)}, {location.longitude.toFixed(4)})
            </span>
          ) : (
            "ยังไม่มีการจัดเก็บตำแหน่งปัจจุบันของคุณ"
          )}
        </p>
        {location && (
          <button
            type="button"
            onClick={clearLocation}
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            ลบประวัติตำแหน่งทั้งหมด
          </button>
        )}
      </div>
    </div>
  );
}
