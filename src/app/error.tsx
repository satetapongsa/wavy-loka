"use client";

import Link from "next/link";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
      <p className="text-5xl font-extrabold text-rose-600">500</p>
      <h1 className="text-2xl font-bold text-slate-900">เกิดข้อผิดพลาดของระบบ</h1>
      <p className="text-sm text-slate-500">ขออภัย ระบบไม่สามารถประมวลผลคำขอนี้ได้ในขณะนี้</p>
      <div className="flex justify-center gap-3">
        <button type="button" onClick={reset} className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white">
          ลองใหม่อีกครั้ง
        </button>
        <Link href="/" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700">
          กลับหน้าหลัก
        </Link>
      </div>
    </div>
  );
}
