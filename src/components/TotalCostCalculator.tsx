"use client";

import { useState } from "react";
import { Calculator, Loader2, TrainFront } from "lucide-react";
import { calculateTotalMonthlyCost } from "@/lib/commute-cost";
import { formatTHB } from "@/lib/i18n";
import { useApp } from "./AppProvider";

interface TotalCostCalculatorProps {
  accommodationId: string;
  accommodationTitle: string;
  destLat: number;
  destLng: number;
  initialMonthlyRent?: number | null;
}

export function TotalCostCalculator({
  accommodationId,
  accommodationTitle,
  destLat,
  destLng,
  initialMonthlyRent,
}: TotalCostCalculatorProps) {
  const { language } = useApp();
  const [workplaceQuery, setWorkplaceQuery] = useState("BTS อโศก");
  const [rentInput, setRentInput] = useState(initialMonthlyRent ? String(initialMonthlyRent) : "4500");
  const [commuteDays, setCommuteDays] = useState("22");
  const [loading, setLoading] = useState(false);
  const [routeInfo, setRouteInfo] = useState<{
    originLabel: string;
    oneWayFareThb: number;
    oneWayMinutes: number;
    modeLabel: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workplaceQuery.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const geoRes = await fetch(`/api/geocode?q=${encodeURIComponent(workplaceQuery.trim())}`);
      const geoData = await geoRes.json();
      const target = geoData.results?.[0];
      if (!target) {
        setError("ไม่พบสถานที่ทำงาน/มหาวิทยาลัยที่ระบุ กรุณาลองชื่ออื่น เช่น BTS อโศก, สยาม, จุฬา");
        return;
      }

      const routeRes = await fetch("/api/routes/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originLat: target.latitude,
          originLng: target.longitude,
          destinationLat: destLat,
          destinationLng: destLng,
          originLabel: target.label,
          destinationLabel: accommodationTitle,
          accommodationId,
        }),
      });
      const routeData = await routeRes.json();
      const options = routeData.options || [];
      const transitOpt =
        options.find((o: { mode: string }) => o.mode === "MULTIMODAL" || o.mode === "TRANSIT") || options[0];

      if (!transitOpt) {
        setError("ไม่สามารถคำนวณเส้นทางได้");
        return;
      }

      setRouteInfo({
        originLabel: target.label,
        oneWayFareThb: transitOpt.estimatedFareThb ?? 0,
        oneWayMinutes: transitOpt.totalDurationMinutes,
        modeLabel: transitOpt.strategyLabelTh,
      });
    } catch {
      setError("เกิดข้อผิดพลาดในการคำนวณ");
    } finally {
      setLoading(false);
    }
  };

  const summary = routeInfo
    ? calculateTotalMonthlyCost({
        monthlyRentThb: Number(rentInput || 0),
        oneWayFareThb: routeInfo.oneWayFareThb,
        oneWayMinutes: routeInfo.oneWayMinutes,
        commuteDaysPerMonth: Number(commuteDays || 22),
      })
    : null;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-2">
        <Calculator className="h-5 w-5 text-orange-600" />
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
          {language === "th" ? "คำนวณค่าเช่า + ค่าเดินทางรวมต่อเดือน" : "Total Monthly Cost Calculator"}
        </h2>
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {language === "th"
          ? "ระบุสถานที่ทำงานหรือมหาวิทยาลัย เพื่อประเมินค่าใช้จ่ายรวม (ค่าเช่า + ค่าเดินทางไป-กลับต่อเดือน)"
          : "Enter your workplace or university to estimate total monthly rent plus round-trip commute costs."}
      </p>

      <form onSubmit={handleCalculate} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
            ที่ทำงาน / มหาวิทยาลัย
          </label>
          <input
            type="text"
            value={workplaceQuery}
            onChange={(e) => setWorkplaceQuery(e.target.value)}
            placeholder="เช่น BTS อโศก, สยาม, จุฬา"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
            ค่าเช่า/เดือน (บาท)
          </label>
          <input
            type="number"
            min={0}
            value={rentInput}
            onChange={(e) => setRentInput(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
            วันเดินทาง/เดือน
          </label>
          <input
            type="number"
            min={1}
            max={31}
            value={commuteDays}
            onChange={(e) => setCommuteDays(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          />
        </div>
        <div className="sm:col-span-4">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TrainFront className="h-3.5 w-3.5" />}
            คำนวณค่าใช้จ่ายรวม
          </button>
        </div>
      </form>

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {summary && routeInfo && (
        <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 space-y-3 dark:border-orange-900/50 dark:bg-orange-950/30">
          <div className="text-xs text-zinc-700 dark:text-zinc-300">
            เส้นทางไป <strong>{routeInfo.originLabel}</strong> ({routeInfo.modeLabel}):{" "}
            <strong>~{routeInfo.oneWayMinutes} นาที/เที่ยว</strong> | ค่าโดยสารประมาณ{" "}
            <strong>{formatTHB(routeInfo.oneWayFareThb, language)}/เที่ยว</strong>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-lg bg-white p-3 dark:bg-zinc-900">
              <span className="block text-zinc-400">ค่าเช่าต่อเดือน</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{formatTHB(summary.monthlyRentThb, language)}</span>
            </div>
            <div className="rounded-lg bg-white p-3 dark:bg-zinc-900">
              <span className="block text-zinc-400">ค่าเดินทาง/เดือน</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{formatTHB(summary.monthlyTransitCostThb, language)}</span>
            </div>
            <div className="rounded-lg bg-white p-3 dark:bg-zinc-900">
              <span className="block text-zinc-400">เวลาเดินทางรวม/เดือน</span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100">{summary.monthlyCommuteHours} ชม.</span>
            </div>
            <div className="rounded-lg bg-orange-600 p-3 text-white">
              <span className="block text-orange-100">รวมค่าใช้จ่าย/เดือน</span>
              <span className="text-base font-extrabold">{formatTHB(summary.totalMonthlyCostThb, language)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
