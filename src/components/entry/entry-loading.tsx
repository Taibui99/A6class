"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const FLORAL_TONES = [
  "rgba(244,63,94,0.22)",
  "rgba(236,72,153,0.2)",
  "rgba(251,191,36,0.18)",
];

const FALLBACK_DELAY_MS = 1200;

export function EntryLoading({ to = "/login" }: { to?: string }) {
  const router = useRouter();
  const [showFallback, setShowFallback] = useState(false);

  useEffect(() => {
    router.replace(to);
  }, [router, to]);

  useEffect(() => {
    const timer = setTimeout(() => setShowFallback(true), FALLBACK_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main
      className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-gradient-to-br from-rose-50 via-pink-50 to-amber-50/50 p-6 text-rose-950"
      aria-busy="true"
    >
      {/* Nền Pink Floral: ba quầng sáng mờ trôi nhẹ */}
      <div aria-hidden className="absolute inset-0">
        {FLORAL_TONES.map((tone, index) => (
          <span
            key={tone}
            className="entry-glow absolute size-[62vmin] rounded-full motion-reduce:animate-none"
            style={{
              background: `radial-gradient(circle, ${tone}, transparent 68%)`,
              animationDelay: `${index * -5}s`,
              left: index === 1 ? "auto" : "-12%",
              right: index === 1 ? "-10%" : "auto",
              top: index === 2 ? "auto" : "-24%",
              bottom: index === 2 ? "-34%" : "auto",
            }}
          />
        ))}
      </div>

      <div className="relative flex flex-col items-center gap-6 text-center">
        <span
          aria-hidden
          className="entry-bob motion-reduce:animate-none flex size-24 flex-col items-center justify-center rounded-[28px] border border-rose-200 bg-white/85 shadow-lg shadow-rose-200/50 backdrop-blur"
        >
          <span className="text-4xl leading-none">🌸</span>
          <span className="mt-1 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
            12A6
          </span>
        </span>

        <div className="flex items-center gap-2.5">
          <span className="text-xl font-black tracking-tight text-rose-950">
            A6<span className="text-rose-500">CLASS</span>
          </span>
        </div>

        {/* Thanh tiến trình hồng phấn */}
        <div
          role="status"
          aria-live="polite"
          className="h-2 w-52 overflow-hidden rounded-full bg-rose-200/70 p-0.5 ring-1 ring-rose-200"
        >
          <span className="entry-progress block h-full w-1/3 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 motion-reduce:animate-none" />
        </div>

        <p className="text-sm font-medium text-rose-700/80">
          Đang chuẩn bị không gian Lớp 12A6…
        </p>

        {showFallback && (
          <Link
            href={to}
            className="rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-rose-200 transition hover:opacity-95"
          >
            Vào thẳng trang đăng nhập
          </Link>
        )}
      </div>
    </main>
  );
}
