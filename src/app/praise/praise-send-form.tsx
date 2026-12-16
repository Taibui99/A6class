"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { HeartHandshake, Send, CheckCircle2, ChevronDown, Search, Check } from "lucide-react";

type Peer = { id: string; fullName: string; teamName: string };

export function PraiseSendForm({ peers }: { peers: Peer[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [targetUserId, setTargetUserId] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const pickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [pickerOpen]);

  const selectedPeer = useMemo(
    () => peers.find((p) => p.id === targetUserId) ?? null,
    [peers, targetUserId]
  );

  const filteredPeers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return peers;
    return peers.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.teamName.toLowerCase().includes(q)
    );
  }, [peers, query]);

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
        setQuery("");
        setPickerOpen(false);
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
          {/* Custom Lotus-Pastel Searchable Picker (replaces native HTML <select>) */}
          <div ref={pickerRef} className="relative">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 rounded-2xl border border-pink-200 bg-[#FFFDF9] px-3 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:border-rose-300 focus:border-rose-400"
            >
              <span className={selectedPeer ? "truncate text-slate-900" : "truncate text-slate-400"}>
                {selectedPeer
                  ? `${selectedPeer.fullName} (${selectedPeer.teamName})`
                  : "Chọn bạn muốn khen"}
              </span>
              <ChevronDown
                className={`size-4 shrink-0 text-pink-400 transition-transform ${
                  pickerOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {pickerOpen && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-pink-200 bg-white shadow-xl shadow-pink-100/80">
                <div className="flex items-center gap-2 border-b border-pink-100 bg-pink-50/40 px-3 py-2">
                  <Search className="size-3.5 shrink-0 text-pink-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm tên bạn hoặc tổ..."
                    className="w-full bg-transparent text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-hidden"
                  />
                </div>
                <div className="max-h-56 overflow-y-auto p-1.5">
                  {filteredPeers.length === 0 ? (
                    <p className="px-3 py-3 text-center text-[11px] font-medium text-slate-400">
                      Không tìm thấy bạn phù hợp.
                    </p>
                  ) : (
                    filteredPeers.map((p) => {
                      const active = p.id === targetUserId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setTargetUserId(p.id);
                            setPickerOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                            active
                              ? "bg-pink-50 font-extrabold text-pink-600"
                              : "font-semibold text-slate-700 hover:bg-pink-50/50"
                          }`}
                        >
                          <span className="truncate">
                            {p.fullName} <span className="text-[11px] font-medium text-slate-400">({p.teamName})</span>
                          </span>
                          {active && <Check className="size-3.5 shrink-0 text-pink-500" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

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
              disabled={saving || !targetUserId}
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
