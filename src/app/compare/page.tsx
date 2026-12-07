"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { formatTHB, PERIOD_LABELS } from "@/lib/i18n";
import { formatDistance } from "@/lib/geo";
import { GitCompare, Trash2, Check, X, ArrowRight } from "lucide-react";

interface ComparedItem {
  id: string;
  slug: string;
  title: string;
  isDemo: boolean;
  sourceType: string;
  areaSqm?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  minContractMonths?: number | null;
  depositMonths?: number | null;
  waterIncluded: boolean;
  electricityIncluded: boolean;
  type: { nameTh: string };
  address?: { district: string; province: string } | null;
  prices: Array<{ amount: number; periodType: string; sourceLabel: string }>;
  amenities?: Record<string, boolean> | null;
  reviews?: Array<{ rating: number }>;
  nearbyStations?: Array<{ nameTh: string; distanceMeters: number }>;
}

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare } = useApp();
  const [items, setItems] = useState<ComparedItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (compareIds.length === 0) {
      setItems([]);
      return;
    }
    setLoading(true);
    Promise.all(
      compareIds.map((id) =>
        fetch(`/api/accommodations/${encodeURIComponent(id)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((d) =>
            d?.accommodation ? { ...d.accommodation, nearbyStations: d.nearbyStations || [] } : null
          )
      )
    )
      .then((res) => setItems(res.filter(Boolean)))
      .finally(() => setLoading(false));
  }, [compareIds]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <GitCompare className="h-6 w-6 text-teal-600" />
            เปรียบเทียบที่พัก ({items.length}/4 แห่ง)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            เปรียบเทียบราคา ขนาดห้อง เงื่อนไขสัญญา สิ่งอำนวยความสะดวก และระยะทางสถานีรถไฟฟ้า
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCompare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            ล้างตารางเปรียบเทียบ
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-slate-500">กำลังโหลดข้อมูลเปรียบเทียบ...</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
          <p className="font-bold text-slate-800">ยังไม่มีที่พักในตารางเปรียบเทียบ</p>
          <p className="text-xs text-slate-500">กดปุ่มเปรียบเทียบ (ไอคอนลูกศรไขว้) บนการ์ดที่พักเพื่อนำมาเปรียบเทียบสูงสุด 4 แห่ง</p>
          <Link href="/search" className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white">
            ไปค้นหาที่พัก <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="w-44 p-4 font-bold text-slate-700">หัวข้อเปรียบเทียบ</th>
                {items.map((item) => (
                  <th key={item.id} className="p-4 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/accommodation/${item.slug}`} className="font-bold text-sm text-slate-900 hover:text-teal-700">
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCompare(item.id)}
                        className="text-slate-400 hover:text-rose-600"
                        title="นำออก"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="mt-1 inline-block rounded bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                      {item.isDemo ? "Demo Sample" : item.sourceType}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-4 font-semibold text-slate-700">ประเภทที่พัก</td>
                {items.map((i) => <td key={i.id} className="p-4">{i.type.nameTh}</td>)}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">ราคา</td>
                {items.map((i) => (
                  <td key={i.id} className="p-4 font-bold text-teal-700">
                    {i.prices[0]
                      ? `${formatTHB(i.prices[0].amount)} ${PERIOD_LABELS[i.prices[0].periodType]?.th || ""}`
                      : "ยังไม่ระบุจากแหล่งข้อมูล"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">ทำเล</td>
                {items.map((i) => (
                  <td key={i.id} className="p-4">{i.address ? `${i.address.district}, ${i.address.province}` : "-"}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">สถานีรถไฟฟ้าใกล้ที่สุด</td>
                {items.map((i) => (
                  <td key={i.id} className="p-4">
                    {i.nearbyStations?.[0]
                      ? `${i.nearbyStations[0].nameTh} (${formatDistance(i.nearbyStations[0].distanceMeters)})`
                      : "ไม่มีข้อมูลสถานีใกล้เคียง"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">ขนาดพื้นที่</td>
                {items.map((i) => <td key={i.id} className="p-4">{i.areaSqm ? `${i.areaSqm} ตร.ม.` : "ไม่ระบุ"}</td>)}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-slate-700">สัญญาขั้นต่ำ / มัดจำ</td>
                {items.map((i) => (
                  <td key={i.id} className="p-4">
                    {i.minContractMonths ? `${i.minContractMonths} เดือน` : "ไม่ระบุ"} /{" "}
                    {i.depositMonths ? `มัดจำ ${i.depositMonths} เดือน` : "ไม่ระบุ"}
                  </td>
                ))}
              </tr>
              {[
                ["airCon", "เครื่องปรับอากาศ"],
                ["wifi", "Wi-Fi"],
                ["furnished", "เฟอร์นิเจอร์"],
                ["parking", "ที่จอดรถ"],
                ["fitness", "ฟิตเนส"],
                ["pool", "สระว่ายน้ำ"],
                ["petFriendly", "เลี้ยงสัตว์ได้"],
              ].map(([key, label]) => (
                <tr key={key}>
                  <td className="p-4 font-semibold text-slate-700">{label}</td>
                  {items.map((i) => (
                    <td key={i.id} className="p-4">
                      {i.amenities?.[key] ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <X className="h-4 w-4 text-slate-300" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
