"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { MessageSquare, Send } from "lucide-react";

interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string;
  subject?: string | null;
  body: string;
  createdAt: string;
  sender: { id: string; name: string; email: string };
  receiver: { id: string; name: string; email: string };
}

export default function MessagesPage() {
  const { user } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [loading, setLoading] = useState(true);

  const loadMessages = () => {
    fetch("/api/messages")
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((d) => {
        const list: ChatMessage[] = d.messages || [];
        setMessages(list);
        if (!selectedPartnerId && list.length > 0 && user) {
          const first = list[list.length - 1];
          const partner = first.senderId === user.id ? first.receiverId : first.senderId;
          setSelectedPartnerId(partner);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadMessages();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl p-12 text-center space-y-3">
        <p className="font-bold text-zinc-900 dark:text-zinc-100">กรุณาเข้าสู่ระบบเพื่อดูกล่องข้อความ</p>
        <Link href="/auth/login" className="inline-block rounded-xl bg-orange-600 px-5 py-2 text-xs font-semibold text-white">
          เข้าสู่ระบบ
        </Link>
      </div>
    );
  }

  // Group conversations by partner user
  const partnersMap = new Map<string, { id: string; name: string; email: string; lastBody: string; lastAt: string }>();
  for (const m of messages) {
    const isMe = m.senderId === user.id;
    const partner = isMe ? m.receiver : m.sender;
    partnersMap.set(partner.id, {
      id: partner.id,
      name: partner.name,
      email: partner.email,
      lastBody: m.body,
      lastAt: m.createdAt,
    });
  }
  const partners = Array.from(partnersMap.values());
  const activeThread = messages.filter(
    (m) =>
      (m.senderId === user.id && m.receiverId === selectedPartnerId) ||
      (m.receiverId === user.id && m.senderId === selectedPartnerId)
  );

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartnerId || !replyText.trim()) return;
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receiverId: selectedPartnerId, body: replyText.trim() }),
    });
    if (res.ok) {
      setReplyText("");
      loadMessages();
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
        <MessageSquare className="h-6 w-6 text-orange-600" />
        กล่องข้อความสนทนา (In-App Messaging)
      </h1>

      {loading ? (
        <p className="text-sm text-zinc-500">กำลังโหลดข้อความ...</p>
      ) : partners.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
          ยังไม่มีบทสนทนา — คุณสามารถส่งข้อความสอบถามจากหน้ารายละเอียดที่พักได้ทันที
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 rounded-2xl border border-zinc-200 bg-white overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
          {/* Conversation List */}
          <div className="border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
            {partners.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPartnerId(p.id)}
                className={`w-full p-4 text-left transition ${
                  selectedPartnerId === p.id
                    ? "bg-orange-50 dark:bg-orange-950/30"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                }`}
              >
                <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{p.name}</p>
                <p className="text-xs text-zinc-500 truncate mt-0.5">{p.lastBody}</p>
              </button>
            ))}
          </div>

          {/* Active Thread */}
          <div className="md:col-span-2 flex flex-col h-[460px]">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {activeThread.map((m) => {
                const isMe = m.senderId === user.id;
                return (
                  <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-xs ${
                        isMe
                          ? "bg-orange-600 text-white"
                          : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
                      }`}
                    >
                      <p>{m.body}</p>
                      <p className={`mt-1 text-[10px] ${isMe ? "text-orange-100" : "text-zinc-400"}`}>
                        {new Date(m.createdAt).toLocaleString("th-TH")}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSendReply} className="flex gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="พิมพ์ข้อความตอบกลับ..."
                className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
              >
                <Send className="h-3.5 w-3.5" />
                ส่ง
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
