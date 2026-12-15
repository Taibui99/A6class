import type React from "react";

/**
 * Instant 0ms welcome transition shown immediately when navigating to /praise
 * while the server fetches class posts & moments in the background.
 */
export default function PraiseLoading() {
  return (
    <div className="fixed inset-0 z-[130] flex flex-col items-center justify-center overflow-hidden bg-[#FFF8FB] px-6 text-center select-none">
      <div className="flex flex-col items-center gap-2.5 sm:gap-3">
        <span
          style={{ "--word-tilt": "-3deg", animationDelay: "20ms" } as React.CSSProperties}
          className="locket-word-pop text-4xl font-black tracking-tight text-pink-500 sm:text-6xl"
        >
          VƯỜN HOA
        </span>
        <span
          style={{ "--word-tilt": "2.5deg", animationDelay: "110ms" } as React.CSSProperties}
          className="locket-word-pop text-4xl font-black tracking-tight text-rose-500 sm:text-6xl"
        >
          KHOẢNG KHẮC
        </span>
        <span
          style={{ "--word-tilt": "-2deg", animationDelay: "200ms" } as React.CSSProperties}
          className="locket-word-pop rounded-full bg-amber-100 px-6 py-1 text-3xl font-black tracking-wide text-amber-600 sm:text-5xl"
        >
          12A6
        </span>
      </div>
      <p className="mt-8 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
        Đang mở không gian lớp 12A6...
      </p>
    </div>
  );
}
