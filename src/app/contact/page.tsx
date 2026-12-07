"use client";

import { useState } from "react";
import { Mail, Send } from "lucide-react";

export default function ContactPage() {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, body }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatus("ส่งข้อความถึงทีมงาน WAVYLOKA เรียบร้อยแล้ว");
      setSubject("");
      setBody("");
    } else {
      setStatus(data.error || "กรุณาเข้าสู่ระบบก่อนส่งข้อความ หรือส่งอีเมลมาที่ support@wavyloka.local");
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Mail className="h-6 w-6 text-teal-600" />
        ติดต่อทีมงาน WAVYLOKA
      </h1>
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">หัวข้อที่ต้องการติดต่อ</label>
          <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">รายละเอียด</label>
          <textarea rows={5} required value={body} onChange={(e) => setBody(e.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
        </div>
        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-semibold text-white">
          <Send className="h-4 w-4" />
          ส่งข้อความ
        </button>
        {status && <p className="text-xs text-teal-700">{status}</p>}
      </form>
    </div>
  );
}
