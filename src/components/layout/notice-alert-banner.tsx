"use client";

import { useState } from "react";
import Link from "next/link";
import { BellRing, CalendarCheck2, ChevronRight, X } from "lucide-react";

export function NoticeAlertBanner({
  isTeacher,
  pendingCount,
  isSummaryDay,
  weekLabel,
}: {
  isTeacher: boolean;
  pendingCount: number;
  isSummaryDay: boolean;
  weekLabel: string;
}) {
  const [dismissedPending, setDismissedPending] = useState(false);
  const [dismissedSummary, setDismissedSummary] = useState(false);

  const showPending = isTeacher && pendingCount > 0 && !dismissedPending;
  const showSummary = isSummaryDay && !dismissedSummary;

  if (!showPending && !showSummary) return null;

  return (
    <div className="mb-4 space-y-2.5">
      {showPending && (
        <div className="anim-stagger flex items-center justify-between gap-3 rounded-2xl border border-pink-200/90 bg-gradient-to-r from-pink-50 via-rose-50/90 to-amber-50/70 px-4 py-3 shadow-xs">
          <div className="flex min-w-0 items-center gap-3">
            <span className="lotus-badge-pulse flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 text-white shadow-xs">
              <BellRing className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 sm:text-sm">
                Có {pendingCount} phiếu điểm đang chờ duyệt
              </p>
              <p className="truncate text-[11px] font-medium text-slate-600">
                Cán sự lớp vừa ghi nhận điểm mới, bấm để kiểm tra và duyệt ngay.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/approvals"
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs transition hover:brightness-105 active:scale-95"
            >
              <span>Duyệt ngay</span>
              <ChevronRight className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setDismissedPending(true)}
              aria-label="Ẩn thông báo duyệt điểm"
              className="rounded-lg p-1 text-slate-400 hover:bg-white/70 hover:text-slate-600"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {showSummary && (
        <div className="anim-stagger flex items-center justify-between gap-3 rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50 via-yellow-50/80 to-sky-50 px-4 py-3 shadow-xs">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-400 text-white shadow-xs">
              <CalendarCheck2 className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 sm:text-sm">
                Hôm nay là ngày tổng kết điểm {weekLabel}!
              </p>
              <p className="truncate text-[11px] font-medium text-slate-600">
                Xem bảng xếp hạng Top 3, thi đua tổ và xuất báo cáo tuần của lớp 12A6.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/weekly-ranking"
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-sky-500 to-blue-500 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs transition hover:brightness-105 active:scale-95"
            >
              <span>Xem tổng kết</span>
              <ChevronRight className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setDismissedSummary(true)}
              aria-label="Ẩn thông báo tổng kết tuần"
              className="rounded-lg p-1 text-slate-400 hover:bg-white/70 hover:text-slate-600"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
