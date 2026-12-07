"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Bell, CheckCheck } from "lucide-react";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { user } = useApp();
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/user/notifications")
      .then((r) => r.json())
      .then((d) => setItems(d.notifications || []))
      .catch(() => {});
  }, [user]);

  const markAllRead = async () => {
    await fetch("/api/user/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
          <Bell className="h-6 w-6 text-teal-600" />
          ศูนย์การแจ้งเตือน (Notification Center)
        </h1>
        {items.some((i) => !i.isRead) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <CheckCheck className="h-4 w-4 text-teal-600" />
            อ่านทั้งหมดแล้ว
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          ยังไม่มีการแจ้งเตือนใหม่
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div key={n.id} className={`rounded-2xl border p-4 ${n.isRead ? "border-slate-200 bg-white" : "border-teal-300 bg-teal-50/50"}`}>
              <div className="flex items-center justify-between">
                <p className="font-bold text-sm text-slate-900">{n.title}</p>
                <span className="text-[11px] text-slate-400">{new Date(n.createdAt).toLocaleString("th-TH")}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{n.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
