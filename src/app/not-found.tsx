import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
      <p className="text-5xl font-extrabold text-teal-600">404</p>
      <h1 className="text-2xl font-bold text-slate-900">ไม่พบหน้าที่คุณต้องการ</h1>
      <p className="text-sm text-slate-500">ลิงก์นี้อาจถูกย้ายหรือไม่มีอยู่ในระบบ WAVYLOKA</p>
      <Link href="/" className="inline-block rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white">
        กลับสู่หน้าหลัก
      </Link>
    </div>
  );
}
