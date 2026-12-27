"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Gamepad2,
  Sparkles,
  Swords,
  ArrowRight,
  Archive,
  Bot,
  Users,
  Clock,
} from "lucide-react";

import { ChessGameClient } from "@/components/chess/chess-game-client";

export function MinigameHubClient({
  fullName,
  avatarUrl,
  isTeacher,
}: {
  fullName: string;
  avatarUrl: string | null;
  isTeacher: boolean;
}) {
  const [activeGame, setActiveGame] = useState<"hub" | "chess">("hub");

  if (activeGame === "chess") {
    return (
      <ChessGameClient
        fullName={fullName}
        avatarUrl={avatarUrl}
        onBack={() => setActiveGame("hub")}
      />
    );
  }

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
              Xin chào {fullName}! Chơi giải trí nhẹ nhàng, mượt trên điện thoại cùng bạn bè.
            </p>
          </div>

          {isTeacher && (
            <Link
              href="/admin"
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-2xl bg-white/30 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/45 transition-colors hover:bg-white/40"
            >
              <Archive className="size-4" />
              <span>Quản trị &amp; Minigame cũ</span>
            </Link>
          )}
        </div>
      </div>

      {/* Featured Game: Cờ Vua 12A6 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setActiveGame("chess")}
          className="soft-card group flex flex-col justify-between p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] sm:p-6"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm transition-transform group-hover:scale-105">
                <Swords className="size-7" />
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700">
                MỚI · HOT
              </span>
            </div>

            <h2 className="mt-4 text-lg font-extrabold text-slate-900">
              Cờ Vua 12A6 (Chess.com Mini)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Bàn cờ chuẩn luật FIDE, đấu Bot 3 cấp độ hoặc 2 người cùng máy, có đồng hồ đếm ngược, gợi ý, đi lại, âm thanh và 3 màu bàn cờ.
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2.5 py-1 text-pink-600">
                <Bot className="size-3" /> Bot 3 cấp độ
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-sky-600">
                <Users className="size-3" /> 2 người cùng máy
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                <Clock className="size-3" /> 3p / 5p / 10p
              </span>
            </div>
          </div>

          <div className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-extrabold text-white shadow-xs">
            <span>Vào chơi ngay</span>
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>

        {/* Coming soon card */}
        <div className="soft-card flex flex-col items-center justify-center p-6 text-center sm:p-8">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-100 via-rose-100 to-sky-100 text-pink-500 shadow-xs ring-1 ring-pink-200/70">
            <Sparkles className="size-7" />
          </div>
          <h3 className="mt-3 text-base font-extrabold text-slate-900">
            Thêm trò chơi mới sắp ra mắt
          </h3>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
            Kho Minigame 12A6 sẽ tiếp tục bổ sung thêm các trò chơi giải trí nhẹ nhàng khác cho cả lớp.
          </p>
        </div>
      </div>
    </div>
  );
}
