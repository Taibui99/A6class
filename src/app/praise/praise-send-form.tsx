"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HeartHandshake, Send, CheckCircle2 } from "lucide-react";

type Peer = { id: string; fullName: string; teamName: string };

export function PraiseSendForm({ peers }: { peers: Peer[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [targetUserId, setTargetUserId] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetUserId || !reason.trim()) return;
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId,
          reason: reason.trim(),
          amount: 1,
          category: "PRAISE",
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setMsg("Đã gửi bông hoa tuyên dương! (GVCN sẽ duyệt cộng điểm nếu hợp lệ)");
        setReason("");
        setTargetUserId("");
        setOpen(false);
        router.refresh();
      } else {
        setMsg(json.error || "Không thể gửi lời khen.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-3xl border border-rose-200/80 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
          <HeartHandshake className="size-4 text-rose-500" />
          <span>Thấy bạn làm việc tốt? Gửi ngay một bông hoa tuyên dương cho bạn nhé!</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:brightness-105"
        >
          <Send className="size-3.5" />
          {open ? "Đóng lại" : "Gửi lời khen"}
        </button>
      </div>

      {msg && (
        <p className="mt-2.5 flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="size-4 shrink-0" />
          {msg}
        </p>
      )}

      {open && (
        <form onSubmit={handleSubmit} className="mt-3 grid gap-2.5 border-t border-rose-100 pt-3 sm:grid-cols-3">
          <select
            required
            value={targetUserId}
            onChange={(e) => setTargetUserId(e.target.value)}
            className="rounded-2xl border border-pink-200 bg-[#FFFDF9] px-3 py-2.5 text-xs font-bold text-slate-700 outline-hidden focus:border-rose-400"
          >
            <option value="">-- Chọn bạn muốn khen --</option>
            {peers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} ({p.teamName})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Nhặt được của rơi, giúp bạn giải bài tập..."
            className="rounded-2xl border border-pink-200 bg-[#FFFDF9] px-3 py-2.5 text-xs outline-hidden focus:border-rose-400 sm:col-span-2"
          />
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] px-5 py-2 text-xs font-extrabold text-white shadow-xs hover:brightness-105 disabled:opacity-50"
            >
              {saving ? "Đang gửi..." : "Gửi bông hoa (+1đ)"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
