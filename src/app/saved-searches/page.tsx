"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { Bookmark, Trash2 } from "lucide-react";

interface SavedSearchItem {
  id: string;
  name: string;
  queryJson: string;
  resultCount?: number | null;
  createdAt: string;
}

export default function SavedSearchesPage() {
  const { user } = useApp();
  const [items, setItems] = useState<SavedSearchItem[]>([]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/user/saved-searches")
      .then((r) => r.json())
      .then((d) => setItems(d.savedSearches || []))
      .catch(() => {});
  }, [user]);

  const handleDelete = async (id: string) => {
    await fetch(`/api/user/saved-searches?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Bookmark className="h-6 w-6 text-teal-600" />
        การค้นหาที่บันทึกไว้ & แจ้งเตือน
      </h1>

      {!user ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Link href="/auth/login" className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white">เข้าสู่ระบบ</Link>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          ยังไม่มีการค้นหาที่บันทึกไว้
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-bold text-sm text-slate-900">{item.name}</p>
                <p className="text-xs text-slate-500">บันทึกเมื่อ {new Date(item.createdAt).toLocaleDateString("th-TH")}</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/search?${item.queryJson}`} className="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white">
                  เปิดดูผลลัพธ์
                </Link>
                <button type="button" onClick={() => handleDelete(item.id)} className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
