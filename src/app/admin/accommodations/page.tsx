"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, CheckCircle, XCircle, Trash2 } from "lucide-react";

interface AccRow {
  id: string;
  slug: string;
  title: string;
  isDemo: boolean;
  sourceType: string;
  verificationStatus: string;
  type: { nameTh: string };
  address?: { district: string; province: string } | null;
}

export default function AdminAccommodationsPage() {
  const [items, setItems] = useState<AccRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch("/api/admin/accommodations")
      .then(async (r) => {
        if (!r.ok) throw new Error("Admin access required");
        return r.json();
      })
      .then((d) => setItems(d.accommodations || []))
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (id: string, verificationStatus?: string, softDelete?: boolean) => {
    await fetch("/api/admin/accommodations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, verificationStatus, softDelete }),
    });
    load();
  };

  if (error) return <div className="p-12 text-center text-sm text-rose-600">{error}</div>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Building2 className="h-6 w-6 text-teal-600" />
        ตรวจสอบและจัดการประกาศที่พัก
      </h1>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3">ชื่อที่พัก</th>
              <th className="p-3">แหล่งที่มา</th>
              <th className="p-3">สถานะตรวจสอบ</th>
              <th className="p-3">การจัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="p-3">
                  <Link href={`/accommodation/${item.slug}`} className="font-bold text-slate-900 hover:text-teal-700">
                    {item.title}
                  </Link>
                  <p className="text-[11px] text-slate-500">{item.type.nameTh} • {item.address?.province || "-"}</p>
                </td>
                <td className="p-3">{item.isDemo ? "DEMO_SAMPLE" : item.sourceType}</td>
                <td className="p-3 font-semibold">{item.verificationStatus}</td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => moderate(item.id, "VERIFIED")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-white">
                      <CheckCircle className="h-3.5 w-3.5" /> อนุมัติ
                    </button>
                    <button type="button" onClick={() => moderate(item.id, "REJECTED")} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-white">
                      <XCircle className="h-3.5 w-3.5" /> ปฏิเสธ
                    </button>
                    <button type="button" onClick={() => moderate(item.id, undefined, true)} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-white">
                      <Trash2 className="h-3.5 w-3.5" /> ลบ
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
