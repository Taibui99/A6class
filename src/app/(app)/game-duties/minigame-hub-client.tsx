"use client";

import Link from "next/link";
import { Gamepad2, Sparkles, Users, Trophy, ArrowRight, Archive } from "lucide-react";

export function MinigameHubClient({
  fullName,
  isTeacher,
}: {
  fullName: string;
  isTeacher: boolean;
}) {
  return (
    <div className="anim-tab space-y-5">
      {/* Banner */}
      <div className="lotus-banner rounded-3xl p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-1 text-[11px] font-bold">
              <Gamepad2 className="size-3.5" />
              Sân chơi chung Lớp 12A6
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
              Kho Minigame Lớp 12A6
            </h1>
            <p className="mt-0.5 text-xs text-white/90">
              Xin chào {fullName}! Đây là không gian minigame tương tác trực tiếp dành cho cả lớp cùng chơi.
            </p>
          </div>

          {isTeacher && (
            <Link
              href="/admin"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-white/20 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/30"
            >
              <Archive className="size-4" />
              <span>Xem Minigame cũ</span>
            </Link>
          )}
        </div>
      </div>

      {/* Clean Ready Lobby for New Class Games */}
      <div className="soft-card p-6 text-center sm:p-10">
        <div className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-pink-100 via-rose-100 to-sky-100 text-pink-500 shadow-xs ring-1 ring-pink-200/70">
          <Sparkles className="size-8" />
        </div>
        <h2 className="mt-4 text-lg font-extrabold text-slate-900">
          Kho Minigame mới đang sẵn sàng!
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
          Các trò chơi cũ đã được chuyển gọn vào mục <strong>Quản trị GVCN → Minigame cũ</strong>.
          Kho trò chơi mới sẽ hỗ trợ cả lớp vào phòng chơi cùng lúc, tính điểm thi đua và lưu bảng xếp hạng.
        </p>

        <div className="mx-auto mt-6 grid max-w-lg grid-cols-1 gap-3 text-left sm:grid-cols-2">
          <div className="rounded-2xl border border-pink-100 bg-pink-50/40 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-bold text-pink-600">
              <Users className="size-4" />
              Chơi theo Tổ &amp; Cả lớp
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              Tham gia phòng trực tiếp trên điện thoại cùng bạn bè 12A6.
            </p>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-bold text-sky-600">
              <Trophy className="size-4" />
              Cộng điểm &amp; Xếp hạng
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              Kết quả minigame có thể đồng bộ trực tiếp vào bảng điểm tuần.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/praise"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
          >
            <span>Ghé Vườn Hoa &amp; Khoảng Khắc</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
