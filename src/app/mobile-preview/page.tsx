"use client";

import { useState } from "react";
import Link from "next/link";
import {
  RotateCw,
  Smartphone,
  Wifi,
  BatteryCharging,
  Signal,
  ExternalLink,
  Maximize2,
  Minimize2,
} from "lucide-react";

const QUICK_ROUTES = [
  { label: "Đăng nhập", path: "/login" },
  { label: "Tổng quan", path: "/dashboard" },
  { label: "Tuyên dương", path: "/praise" },
  { label: "Xếp hạng tuần", path: "/weekly-ranking" },
  { label: "Trò chơi & Minigame", path: "/game-duties" },
  { label: "Nhanh như chớp", path: "/nhanh-nhu-chop" },
];

export default function MobilePreviewPage() {
  const [activeRoute, setActiveRoute] = useState("/dashboard");
  const [reloadKey, setReloadKey] = useState(0);
  const [scale, setScale] = useState<1 | 0.85>(0.85);

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50/70 to-amber-50/40 px-4 py-6 text-slate-800">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center lg:gap-10">
        {/* Control Panel */}
        <aside className="w-full max-w-md rounded-3xl border border-rose-200/80 bg-white/85 p-5 shadow-lg shadow-rose-100/60 backdrop-blur-md lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-3 border-b border-rose-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-sm">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900">
                  Mô phỏng điện thoại thật
                </h1>
                <p className="text-xs text-slate-500">
                  iPhone 15 Pro • 390 × 844 px
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setScale((s) => (s === 1 ? 0.85 : 1))}
                title={scale === 1 ? "Thu gọn 85%" : "Kích thước thật 100%"}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
              >
                {scale === 1 ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" /> 85%
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" /> 100%
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                title="Tải lại màn hình điện thoại"
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-rose-50"
              >
                <RotateCw className="h-3.5 w-3.5" /> Tải lại
              </button>
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-rose-600">
              Chuyển nhanh trang đang xem
            </p>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_ROUTES.map((item) => {
                const isActive = activeRoute === item.path;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      setActiveRoute(item.path);
                      setReloadKey((k) => k + 1);
                    }}
                    className={`rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      isActive
                        ? "border-rose-400 bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm"
                        : "border-rose-100 bg-rose-50/60 text-slate-700 hover:border-rose-300 hover:bg-rose-100/70"
                    }`}
                  >
                    {item.label}
                    <span
                      className={`mt-0.5 block font-mono text-[10px] font-normal ${
                        isActive ? "text-rose-100" : "text-slate-400"
                      }`}
                    >
                      {item.path}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50/50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Mẹo chấm thử:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>
                Bấm trực tiếp vào màn hình điện thoại để đăng nhập, cuộn trang,
                mở bottom nav hay chơi minigame.
              </li>
              <li>
                Muốn mở trên điện thoại thật cùng Wi-Fi, truy cập:{" "}
                <span className="font-mono font-semibold text-rose-700">
                  http://192.168.10.191:3000
                </span>
              </li>
            </ul>
            <Link
              href={activeRoute}
              className="mt-3 inline-flex items-center gap-1.5 font-semibold text-rose-600 hover:text-rose-700"
            >
              Mở toàn màn hình trang hiện tại
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>

        {/* Realistic Phone Frame */}
        <div
          className="origin-top transition-transform duration-200"
          style={{
            transform: `scale(${scale})`,
            height: scale === 0.85 ? "760px" : "892px",
          }}
        >
          <div className="relative rounded-[56px] bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 p-[13px] shadow-[0_28px_70px_-15px_rgba(15,23,42,0.45)] ring-1 ring-slate-700/80">
            {/* Side hardware buttons */}
            <div className="absolute -left-[3px] top-28 h-8 w-[3px] rounded-l-sm bg-slate-700" />
            <div className="absolute -left-[3px] top-40 h-14 w-[3px] rounded-l-sm bg-slate-700" />
            <div className="absolute -left-[3px] top-56 h-14 w-[3px] rounded-l-sm bg-slate-700" />
            <div className="absolute -right-[3px] top-44 h-20 w-[3px] rounded-r-sm bg-slate-700" />

            {/* Inner Screen */}
            <div className="relative flex h-[844px] w-[390px] flex-col overflow-hidden rounded-[44px] bg-white ring-1 ring-black/10">
              {/* iOS Status Bar + Dynamic Island */}
              <div className="relative z-20 flex h-12 shrink-0 items-center justify-between bg-white/95 px-7 pt-2 text-[12px] font-semibold text-slate-900 backdrop-blur">
                <span className="tracking-tight">07:27</span>

                {/* Dynamic Island */}
                <div className="absolute left-1/2 top-2.5 flex h-[28px] w-[112px] -translate-x-1/2 items-center justify-end rounded-full bg-slate-950 px-3 shadow-inner">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-800 ring-1 ring-slate-700" />
                </div>

                <div className="flex items-center gap-1.5 text-slate-800">
                  <Signal className="h-3.5 w-3.5" />
                  <Wifi className="h-3.5 w-3.5" />
                  <BatteryCharging className="h-4 w-4" />
                </div>
              </div>

              {/* Interactive App Viewport */}
              <div className="relative flex-1 overflow-hidden bg-white">
                <iframe
                  key={`${activeRoute}-${reloadKey}`}
                  src={activeRoute}
                  title="Mô phỏng điện thoại Lớp 12A6"
                  className="h-full w-full border-0 bg-white"
                />
              </div>

              {/* iOS Home Indicator */}
              <div className="flex h-5 shrink-0 items-center justify-center bg-white/95">
                <div className="h-1 w-32 rounded-full bg-slate-900/80" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
