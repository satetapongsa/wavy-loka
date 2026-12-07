"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetch("/api/admin/users")
      .then(async (r) => {
        if (!r.ok) throw new Error("Admin access required");
        return r.json();
      })
      .then((d) => setUsers(d.users || []))
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleStatus = async (u: UserRow) => {
    const next = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: u.id, status: next }),
    });
    load();
  };

  if (error) return <div className="p-12 text-center text-sm text-rose-600">{error}</div>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Users className="h-6 w-6 text-teal-600" />
        จัดการผู้ใช้งานและผู้ประกอบการ
      </h1>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3">ชื่อ / อีเมล</th>
              <th className="p-3">บทบาท</th>
              <th className="p-3">สถานะ</th>
              <th className="p-3">การจัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3">
                  <p className="font-bold text-slate-900">{u.name}</p>
                  <p className="text-slate-500">{u.email}</p>
                </td>
                <td className="p-3 font-semibold">{u.role}</td>
                <td className="p-3">{u.status}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleStatus(u)}
                    className={`rounded-lg px-3 py-1.5 font-semibold text-white ${
                      u.status === "ACTIVE" ? "bg-rose-600" : "bg-emerald-600"
                    }`}
                  >
                    {u.status === "ACTIVE" ? "ระงับบัญชี" : "เปิดใช้งาน"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
