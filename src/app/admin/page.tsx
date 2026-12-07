"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Database, Users, Building2, AlertCircle, RefreshCw } from "lucide-react";

interface OverviewData {
  metrics: {
    totalAccommodations: number;
    liveAccommodations: number;
    demoAccommodations: number;
    pendingReviewCount: number;
    totalUsers: number;
    totalOwners: number;
    totalSearches: number;
    totalFavorites: number;
    openReports: number;
  };
  providers: Array<{
    id: string;
    code: string;
    name: string;
    connectionStatus: string;
    lastSuccessfulSync?: string | null;
  }>;
  recentSyncLogs: Array<{
    id: string;
    syncType: string;
    status: string;
    recordsFetched: number;
    recordsCreated: number;
    errorMessage?: string | null;
    startedAt: string;
    provider: { name: string; code: string };
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then(async (r) => {
        if (!r.ok) {
          const d = await r.json();
          throw new Error(d.error || "Forbidden");
        }
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl p-12 text-center space-y-3">
        <ShieldCheck className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="text-xl font-bold text-slate-900">จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ (Admin)</h1>
        <p className="text-xs text-slate-500">
          {error} — หากยังไม่มีบัญชี Admin ให้สร้างผ่านคำสั่ง <code>npm run setup:admin</code> โดยกำหนดค่าใน Environment Variables
        </p>
      </div>
    );
  }

  if (!data) {
    return <div className="p-12 text-center text-sm text-slate-500">กำลังโหลด Admin Dashboard...</div>;
  }

  const m = data.metrics;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <ShieldCheck className="h-6 w-6 text-teal-600" />
            WAVYLOKA Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500">ศูนย์ควบคุมระบบ ข้อมูลผู้ให้บริการ การตรวจสอบประกาศ และความปลอดภัย</p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <Link href="/admin/providers" className="rounded-xl bg-teal-600 px-3.5 py-2 text-white">Providers & Sync</Link>
          <Link href="/admin/accommodations" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">จัดการที่พัก</Link>
          <Link href="/admin/users" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">ผู้ใช้งาน</Link>
          <Link href="/admin/reports" className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-700">รายงาน ({m.openReports})</Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs text-slate-500"><Building2 className="h-4 w-4 text-teal-600" /> ที่พักทั้งหมด</p>
          <p className="mt-1 text-2xl font-extrabold">{m.totalAccommodations}</p>
          <p className="text-[11px] text-slate-400">จริง: {m.liveAccommodations} | Demo: {m.demoAccommodations}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs text-slate-500"><Users className="h-4 w-4 text-sky-600" /> ผู้ใช้ / ผู้ประกอบการ</p>
          <p className="mt-1 text-2xl font-extrabold">{m.totalUsers}</p>
          <p className="text-[11px] text-slate-400">ผู้ประกอบการ: {m.totalOwners}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs text-slate-500"><RefreshCw className="h-4 w-4 text-amber-600" /> รอตรวจสอบ</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">{m.pendingReviewCount}</p>
          <p className="text-[11px] text-slate-400">ค้นหาทั้งหมด: {m.totalSearches} ครั้ง</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs text-slate-500"><AlertCircle className="h-4 w-4 text-rose-600" /> รายงานที่รอตรวจ</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{m.openReports}</p>
          <p className="text-[11px] text-slate-400">รายการโปรดรวม: {m.totalFavorites}</p>
        </div>
      </div>

      {/* Sync Logs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold text-slate-900">
            <Database className="h-5 w-5 text-teal-600" />
            ประวัติการซิงค์ข้อมูลล่าสุด (Data Sync & Error Monitoring)
          </h2>
          <Link href="/admin/providers" className="text-xs font-semibold text-teal-700 hover:underline">จัดการทั้งหมด →</Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-4">ผู้ให้บริการ</th>
                <th className="py-2 pr-4">สถานะ</th>
                <th className="py-2 pr-4">ดึง/สร้าง</th>
                <th className="py-2 pr-4">เวลา</th>
                <th className="py-2">รายละเอียด / Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentSyncLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 font-semibold">{log.provider.name}</td>
                  <td className="py-2.5 pr-4">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      log.status === "SUCCESS" ? "bg-emerald-50 text-emerald-700" :
                      log.status === "FAILED" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"
                    }`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4">{log.recordsFetched} / {log.recordsCreated}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{new Date(log.startedAt).toLocaleString("th-TH")}</td>
                  <td className="py-2.5 text-slate-500">{log.errorMessage || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
