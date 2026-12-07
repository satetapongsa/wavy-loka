import { Compass, ShieldCheck, Database, TrainFront } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-3">
        <h1 className="flex items-center gap-2 text-3xl font-extrabold text-slate-900">
          <Compass className="h-7 w-7 text-teal-600" />
          เกี่ยวกับ WAVYLOKA
        </h1>
        <p className="text-base text-slate-600">
          <strong>Find Your Stay. Find Your Way.</strong> — แพลตฟอร์มค้นหาที่พักอัจฉริยะและวางแผนการเดินทางที่โปร่งใสสำหรับประเทศไทยและระดับสากล
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
          <Database className="h-6 w-6 text-teal-600" />
          <h2 className="font-bold text-slate-900">รวมข้อมูลอย่างโปร่งใส</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            เชื่อมต่อเฉพาะ Official API, Partner API, Open Data และข้อมูลจากผู้ประกอบการโดยตรง พร้อมระบุแหล่งที่มาและเวลาอัปเดตทุกประกาศ
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
          <TrainFront className="h-6 w-6 text-sky-600" />
          <h2 className="font-bold text-slate-900">เชื่อมโยงรถไฟฟ้าและเส้นทาง</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            ค้นหาที่พักใกล้ BTS, MRT, Airport Rail Link และ SRT พร้อมคำนวณเส้นทางเดินทางจริงผ่าน OSRM และโครงข่ายขนส่งสาธารณะ
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
          <ShieldCheck className="h-6 w-6 text-emerald-600" />
          <h2 className="font-bold text-slate-900">ไม่สร้างข้อมูลปลอม</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            WAVYLOKA ยึดหลัก Strict Data Integrity ไม่สร้างราคา รีวิว หรือห้องว่างปลอม และแยกข้อมูลตัวอย่าง (Demo) ออกจากข้อมูลจริงเสมอ
          </p>
        </div>
      </div>
    </div>
  );
}
