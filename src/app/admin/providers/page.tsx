"use client";

import { useEffect, useState } from "react";
import { Database, RefreshCw, Power } from "lucide-react";

interface ProviderRow {
  id: string;
  code: string;
  name: string;
  providerType: string;
  isEnabled: boolean;
  connectionStatus: string;
  requiresApiKey: boolean;
  envKeyName?: string | null;
  termsNote?: string | null;
  lastSuccessfulSync?: string | null;
  _count: { sourceRecords: number; syncLogs: number };
}

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [syncingCode, setSyncingCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch("/api/admin/providers")
      .then(async (r) => {
        if (!r.ok) throw new Error("Admin access required");
        return r.json();
      })
      .then((d) => setProviders(d.providers || []))
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleEnable = async (p: ProviderRow) => {
    await fetch("/api/admin/providers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, isEnabled: !p.isEnabled }),
    });
    load();
  };

  const triggerSync = async (code: string) => {
    setSyncingCode(code);
    setSyncMsg(null);
    try {
      const res = await fetch("/api/admin/providers/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerCode: code, province: "bangkok", limit: 30 }),
      });
      const data = await res.json();
      setSyncMsg(`[${code}] ผลลัพธ์: ${data.status} — ${data.message || `สร้างใหม่ ${data.recordsCreated ?? 0} รายการ`}`);
      load();
    } finally {
      setSyncingCode(null);
    }
  };

  const triggerSyncAll = async () => {
    setSyncingCode("ALL");
    setSyncMsg(null);
    try {
      const res = await fetch("/api/admin/providers/sync-all", { method: "POST" });
      const data = await res.json();
      setSyncMsg(`ซิงค์ทั้งหมดเสร็จสิ้น (${data.providersProcessed ?? 0} Providers)`);
      load();
    } finally {
      setSyncingCode(null);
    }
  };

  if (error) return <div className="p-12 text-center text-sm text-rose-600">{error}</div>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
            <Database className="h-6 w-6 text-orange-600" />
            จัดการแหล่งข้อมูลและผู้ให้บริการ (Data Providers & Sync)
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            เปิด/ปิด การเชื่อมต่อ สั่งซิงค์ข้อมูลด้วยตนเอง และตรวจสอบสถานะ API Key (ระบบไม่สร้างข้อมูลปลอมหากไม่ได้เชื่อมต่อ)
          </p>
        </div>
        <button
          type="button"
          onClick={triggerSyncAll}
          disabled={syncingCode === "ALL"}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${syncingCode === "ALL" ? "animate-spin" : ""}`} />
          {syncingCode === "ALL" ? "กำลังซิงค์ทุกแหล่งข้อมูล..." : "ซิงค์ทุกแหล่งข้อมูลที่เปิดใช้งาน"}
        </button>
      </div>

      {syncMsg && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs font-medium text-teal-900">
          {syncMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {providers.map((p) => (
          <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-bold text-slate-900">{p.name}</h2>
                <p className="text-[11px] text-slate-500">
                  Code: <code>{p.code}</code> • ประเภท: {p.providerType}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  p.connectionStatus === "CONNECTED"
                    ? "bg-emerald-50 text-emerald-700"
                    : p.connectionStatus === "ERROR"
                    ? "bg-rose-50 text-rose-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {p.connectionStatus}
              </span>
            </div>

            <p className="text-xs text-slate-600">{p.termsNote}</p>

            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
              <span>จำนวนประกาศที่เชื่อมโยง: {p._count.sourceRecords}</span>
              {p.envKeyName && <span>Env Key: <code>{p.envKeyName}</code></span>}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => triggerSync(p.code)}
                disabled={syncingCode === p.code || !p.isEnabled}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingCode === p.code ? "animate-spin" : ""}`} />
                {syncingCode === p.code ? "กำลังซิงค์..." : "สั่ง Sync ทันที"}
              </button>
              <button
                type="button"
                onClick={() => toggleEnable(p)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                  p.isEnabled ? "border-slate-200 text-slate-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                {p.isEnabled ? "ปิดใช้งาน" : "เปิดใช้งาน"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
