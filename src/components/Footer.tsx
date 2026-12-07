import Link from "next/link";
import { Compass } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white">
                <Compass className="h-4 w-4" />
              </div>
              <span className="text-base font-bold text-zinc-900 dark:text-white">WAVYLOKA</span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Find Your Stay. Find Your Way. แพลตฟอร์มค้นหาที่พัก เปรียบเทียบข้อมูลจากหลายแหล่ง
              และวางแผนการเดินทางด้วยระบบขนส่งสาธารณะอย่างโปร่งใส
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">ค้นหาที่พัก / Search</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/search" className="hover:text-orange-600">ค้นหาทั้งหมด</Link></li>
              <li><Link href="/nearby" className="hover:text-orange-600">ที่พักใกล้ตำแหน่งปัจจุบัน</Link></li>
              <li><Link href="/transit" className="hover:text-orange-600">แผนที่สถานีรถไฟฟ้า</Link></li>
              <li><Link href="/routes" className="hover:text-orange-600">วางแผนเส้นทาง</Link></li>
              <li><Link href="/compare" className="hover:text-orange-600">เปรียบเทียบที่พัก</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">บัญชีและผู้ประกอบการ</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/owner" className="hover:text-orange-600">Owner Dashboard</Link></li>
              <li><Link href="/owner/create" className="hover:text-orange-600">ลงประกาศที่พัก</Link></li>
              <li><Link href="/wishlist" className="hover:text-orange-600">รายการโปรด</Link></li>
              <li><Link href="/saved-searches" className="hover:text-orange-600">การค้นหาที่บันทึกไว้</Link></li>
              <li><Link href="/history" className="hover:text-orange-600">ประวัติการค้นหา</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">ข้อมูลและนโยบาย</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-orange-600">เกี่ยวกับ WAVYLOKA</Link></li>
              <li><Link href="/help" className="hover:text-orange-600">ศูนย์ช่วยเหลือ</Link></li>
              <li><Link href="/contact" className="hover:text-orange-600">ติดต่อเรา</Link></li>
              <li><Link href="/privacy" className="hover:text-orange-600">นโยบายความเป็นส่วนตัว (PDPA)</Link></li>
              <li><Link href="/terms" className="hover:text-orange-600">ข้อกำหนดการใช้งาน</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-zinc-100 pt-6 text-xs text-zinc-400 dark:border-zinc-800 sm:flex-row">
          <p>© 2026 WAVYLOKA Platform. All rights reserved.</p>
          <p>ข้อมูลแผนที่และ Open Data โดย OpenStreetMap Contributors (ODbL) & Wikimedia Commons | เส้นทางโดย OSRM</p>
        </div>
      </div>
    </footer>
  );
}
