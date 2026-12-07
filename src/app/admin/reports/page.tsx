"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";

interface ReportRow {
  id: string;
  reason: string;
  details?: string | null;
  status: string;
  createdAt: string;
  accommodation: { id: string; slug: string; title: string };
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch("/api/admin/reports")
      .then(async (r) => {
        if (!r.ok) throw new Error("Admin access required");
        return r.json();
      })
      .then((d) => setReports(d.reports || []))
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    load();
  };

  if (error) return <div className="p-12 text-center text-sm text-rose-600">{error}</div>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Flag className="h-6 w-6 text-rose-600" />
        จัดการรายงานประกาศที่น่าสงสัย
      </h1>

      {reports.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          ไม่มีรายงานค้างตรวจสอบ
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
              <div>
                <Link href={`/accommodation/${r.accommodation.slug}`} className="font-bold text-slate-900 hover:underline">
                  {r.accommodation.title}
                </Link>
                <p className="text-slate-600">เหตุผล: {r.reason} — {r.details || "-"}</p>
                <p className="text-slate-400">สถานะ: {r.status}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => updateStatus(r.id, "RESOLVED")} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white">แก้ไขแล้ว</button>
                <button type="button" onClick={() => updateStatus(r.id, "DISMISSED")} className="rounded-lg bg-slate-600 px-3 py-1.5 font-semibold text-white">ยกคำร้อง</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
