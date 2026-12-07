"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { AccommodationCard, AccommodationCardItem } from "@/components/AccommodationCard";
import { Heart } from "lucide-react";

export default function WishlistPage() {
  const { user } = useApp();
  const [items, setItems] = useState<AccommodationCardItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    fetch("/api/user/favorites")
      .then((r) => r.json())
      .then((d) => {
        const list = (d.favorites || []).map((f: { accommodation: AccommodationCardItem & { prices?: AccommodationCardItem["primaryPrice"][] } }) => ({
          ...f.accommodation,
          primaryPrice: f.accommodation.prices?.[0] ?? null,
        }));
        setItems(list);
      })
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Heart className="h-6 w-6 text-rose-500" />
        รายการโปรดของฉัน (Wishlist)
      </h1>

      {!user ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">กรุณาเข้าสู่ระบบเพื่อดูรายการโปรดของคุณ</p>
          <Link href="/auth/login" className="inline-block rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white">เข้าสู่ระบบ</Link>
        </div>
      ) : loading ? (
        <p className="text-sm text-slate-500">กำลังโหลด...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">ยังไม่มีที่พักในรายการโปรด</p>
          <Link href="/search" className="inline-block rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white">ค้นหาที่พัก</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => <AccommodationCard key={item.id} item={item} />)}
        </div>
      )}
    </div>
  );
}
