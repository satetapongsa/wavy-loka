"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { InteractiveMap } from "@/components/InteractiveMap";
import { TrainFront, Info } from "lucide-react";

interface TransitLine {
  id: string;
  code: string;
  nameTh: string;
  nameEn: string;
  operator: string;
  transitType: string;
  colorHex: string;
  stations: Array<{
    id: string;
    code: string;
    nameTh: string;
    nameEn: string;
    latitude: number;
    longitude: number;
    isInterchange: boolean;
  }>;
}

export default function TransitPage() {
  const [lines, setLines] = useState<TransitLine[]>([]);
  const [selectedLineCode, setSelectedLineCode] = useState<string>("ALL");
  const [isLiveGtfs, setIsLiveGtfs] = useState(false);

  useEffect(() => {
    fetch("/api/transit")
      .then((r) => r.json())
      .then((d) => {
        setLines(d.lines || []);
        setIsLiveGtfs(Boolean(d.isLiveGtfsConnected));
      })
      .catch(() => {});
  }, []);

  const visibleLines = selectedLineCode === "ALL" ? lines : lines.filter((l) => l.code === selectedLineCode);
  const mapStations = visibleLines.flatMap((l) =>
    l.stations.map((s) => ({
      id: s.id,
      nameTh: s.nameTh,
      lineNameTh: l.nameTh,
      colorHex: l.colorHex,
      latitude: s.latitude,
      longitude: s.longitude,
    }))
  );

  const routeLines = visibleLines.map((l) => ({
    color: l.colorHex,
    points: l.stations.map((s) => [s.latitude, s.longitude] as [number, number]),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <TrainFront className="h-6 w-6 text-teal-600" />
            แผนที่โครงข่ายรถไฟฟ้าและขนส่งสาธารณะ
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            BTS Skytrain, MRT, Airport Rail Link และรถไฟชานเมืองสายสีแดง — คลิกสถานีเพื่อค้นหาที่พักใกล้เคียง
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedLineCode("ALL")}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              selectedLineCode === "ALL" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            ทุกสาย
          </button>
          {lines.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setSelectedLineCode(l.code)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                selectedLineCode === l.code ? "text-white border-transparent" : "bg-white text-slate-700 border-slate-200"
              }`}
              style={selectedLineCode === l.code ? { backgroundColor: l.colorHex } : undefined}
            >
              {l.nameTh}
            </button>
          ))}
        </div>
      </div>

      {!isLiveGtfs && (
        <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
          <Info className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
          <span>
            แสดงพิกัดสถานีและแนวเส้นทางจาก Open Transit Topology (ยังไม่ได้เชื่อมต่อ GTFS-Realtime สด จึงไม่แสดงตารางเวลาเดินรถแบบเรียลไทม์)
          </span>
        </div>
      )}

      <InteractiveMap
        center={[13.7563, 100.545]}
        zoom={12}
        stations={mapStations}
        routeLines={routeLines}
        heightClass="h-[480px]"
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {visibleLines.map((line) => (
          <div key={line.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: line.colorHex }} />
              <h2 className="font-bold text-slate-900">{line.nameTh}</h2>
              <span className="ml-auto text-xs text-slate-400">{line.operator}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {line.stations.map((st) => (
                <Link
                  key={st.id}
                  href={`/search?lat=${st.latitude}&lng=${st.longitude}&radius=2000&q=${encodeURIComponent(st.nameTh)}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-500 hover:bg-teal-50"
                >
                  {st.code} {st.nameTh}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
