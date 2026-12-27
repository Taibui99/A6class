"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, X, ArrowRight, Trophy } from "lucide-react";

const STORAGE_KEY = "a6class_seen_honor_id";

export function HonorPopup({
  count,
  latestId,
  latestMessage,
}: {
  count: number;
  latestId: string | null;
  latestMessage: string | null;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (count <= 0 || !latestId) return;
    try {
      const seen = window.localStorage.getItem(STORAGE_KEY);
      if (seen !== latestId) {
        const t = window.setTimeout(() => setOpen(true), 450);
        return () => window.clearTimeout(t);
      }
    } catch {
      setOpen(true);
    }
  }, [count, latestId]);

  const dismiss = () => {
    setOpen(false);
    if (latestId) {
      try {
        window.localStorage.setItem(STORAGE_KEY, latestId);
      } catch {
        // ignore
      }
    }
  };

  if (!open || count <= 0) return null;

  const cleanMsg = (latestMessage ?? "").replace(/^\[VINH DANH\]\s*/i, "");

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/35 p-4"
      onClick={dismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Thông báo vinh danh lớp 12A6"
        onClick={(e) => e.stopPropagation()}
        className="anim-card-in relative w-full max-w-sm overflow-hidden rounded-3xl border border-pink-200 bg-white p-5 text-center shadow-2xl"
      >
        <button
          type="button"
          aria-label="Đóng"
          onClick={dismiss}
          className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-pink-50 hover:text-pink-600"
        >
          <X className="size-4" />
        </button>

        <div className="anim-gentle-float mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-pink-400 to-sky-400 text-white shadow-md">
          <Trophy className="size-7" />
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-3 py-1 text-[11px] font-bold text-pink-600">
          <Sparkles className="size-3.5" />
          Vườn Hoa 12A6
        </span>

        <h2 className="mt-2 text-lg font-extrabold tracking-tight text-slate-900">
          Có {count} bạn vừa được vinh danh!
        </h2>

        {cleanMsg && (
          <p className="mt-2 rounded-2xl bg-pink-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
            {cleanMsg}
          </p>
        )}

        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={dismiss}
            className="glass-btn min-h-[40px] flex-1 rounded-full px-4 py-2 text-xs font-bold text-slate-700"
          >
            Để sau
          </button>
          <Link
            href="/praise"
            onClick={dismiss}
            className="glass-btn-pink inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-full px-4 py-2 text-xs font-bold"
          >
            <span>Xem Vườn Hoa</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
