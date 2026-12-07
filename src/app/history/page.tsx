"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { History, Trash2 } from "lucide-react";

interface HistoryItem {
  id: string;
  queryText?: string | null;
  resultCount: number;
  createdAt: string;
}

export default function HistoryPage() {
  const { user } = useApp();
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/user/history")
      .then((r) => r.json())
      .then((d) => setHistory(d.history || []))
      .catch(() => {});
  }, [user]);

  const handleClear = async () => {
    await fetch("/api/user/history", { method: "DELETE" });
    setHistory([]);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
          <History className="h-6 w-6 text-teal-600" />
          ประวัติการค้นหา
        </h1>
        {history.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            ล้างประวัติ
          </button>
        )}
      </div>

      {!user ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Link href="/auth/login" className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white">เข้าสู่ระบบ</Link>
        </div>
      ) : history.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          ยังไม่มีประวัติการค้นหา
        </div>
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {history.map((h) => (
            <div key={h.id} className="flex items-center justify-between p-4 text-xs">
              <div>
                <p className="font-bold text-slate-900">{h.queryText || "การค้นหาตามตัวกรอง / พิกัด"}</p>
                <p className="text-slate-500">พบ {h.resultCount} รายการ • {new Date(h.createdAt).toLocaleString("th-TH")}</p>
              </div>
              <Link href={h.queryText ? `/search?q=${encodeURIComponent(h.queryText)}` : "/search"} className="font-semibold text-teal-700 hover:underline">
                ค้นหาอีกครั้ง
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
