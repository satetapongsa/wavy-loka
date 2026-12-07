"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-5">
        <div className="text-center space-y-1">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">ลืมรหัสผ่าน</h1>
          <p className="text-xs text-slate-500">กรอกอีเมลที่ใช้สมัครเพื่อรับคำแนะนำการตั้งรหัสผ่านใหม่</p>
        </div>

        {submitted ? (
          <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900 space-y-2">
            <p className="font-semibold">รับคำขอเรียบร้อยแล้ว ({email})</p>
            <p>
              หากระบบตั้งค่า SMTP Email Provider แล้ว ระบบจะส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณ
              (ในโหมด Local กรุณาติดต่อ Admin เพื่อรีเซ็ตรหัสผ่าน)
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <button type="submit" className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white">
              ส่งคำขอตั้งรหัสผ่านใหม่
            </button>
          </form>
        )}

        <div className="text-center text-xs">
          <Link href="/auth/login" className="text-teal-700 hover:underline">กลับไปหน้าเข้าสู่ระบบ</Link>
        </div>
      </div>
    </div>
  );
}
