"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

/**
 * Splash Pink Floral — thuần vector/CSS, đồng bộ giao diện Lớp 12A6.
 * Nền hồng phấn dịu + quầng sáng hoa anh đào + cánh hoa lấp lánh + huy hiệu 🌸 12A6
 * và thanh tiến trình thật.
 */

const RUN_MS = 1400;
const FADE_MS = 380;

const subscribeAlways = () => () => {};
const getHydrated = () => true;
const getServerSnapshot = () => false;

const subscribeReduced = (onChange: () => void) => {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  mq?.addEventListener?.("change", onChange);
  return () => mq?.removeEventListener?.("change", onChange);
};
const getReduced = () =>
  typeof window === "undefined"
    ? false
    : (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false);

export function SplashScreen() {
  const pathname = usePathname();
  const hydrated = useSyncExternalStore(subscribeAlways, getHydrated, getServerSnapshot);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, getServerSnapshot);
  const [stage, setStage] = useState<"run" | "fade" | "gone">("run");
  const [progress, setProgress] = useState(0);
  const startedAt = useRef<number>(0);

  // Chỉ chạy splash 1 lần trong mỗi phiên mở tab (tránh làm chậm khi người dùng F5 lại trang),
  // riêng bên trong iframe /mobile-preview vẫn luôn kiểm tra được nếu cần.
  const [alreadySeen] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem("a6_splash_seen") === "1";
    } catch {
      return false;
    }
  });

  const show = hydrated && !alreadySeen && pathname !== "/" && pathname !== "/mobile-preview";
  const skip = !show;

  const playedRef = useRef(false);
  const shownProgress = reduced ? 100 : progress;

  useEffect(() => {
    if (!show || playedRef.current) return;
    playedRef.current = true;
    try {
      sessionStorage.setItem("a6_splash_seen", "1");
    } catch {
      // ignore storage errors
    }

    if (reduced) {
      const t = window.setTimeout(() => setStage("gone"), 420);
      return () => window.clearTimeout(t);
    }

    startedAt.current = performance.now();

    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startedAt.current) / RUN_MS);
      setProgress(Math.round((1 - Math.pow(2, -9 * t)) * 100));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const t1 = window.setTimeout(() => setStage("fade"), RUN_MS);
    const t2 = window.setTimeout(() => setStage("gone"), RUN_MS + FADE_MS);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [show, reduced]);

  const petals = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const s = Math.sin(i * 78.233) * 43758.5453;
        const a = s - Math.floor(s);
        const b = Math.sin(i * 12.9898) * 24634.6345;
        const c = b - Math.floor(b);
        return {
          left: a * 100,
          top: c * 80,
          size: 4 + a * 5,
          delay: a * 3.5,
          dur: 2.2 + c * 3,
        };
      }),
    [],
  );

  if (skip || stage === "gone") return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải Lớp 12A6"
      style={{
        background:
          "linear-gradient(155deg, #fff5f8 0%, #ffe4ec 48%, #fdf2f8 100%)",
      }}
      className={cn(
        "splash-portal fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden",
        stage === "fade" && "splash-hide",
      )}
    >
      {/* ── Nền Pink Floral aurora ───────────────────────────── */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <span
          className="splash-blob absolute h-[62vmin] w-[62vmin] rounded-full"
          style={{
            left: "4%",
            top: "-14%",
            background:
              "radial-gradient(circle, rgba(244,63,94,.24), transparent 68%)",
            opacity: 0.7,
          }}
        />
        <span
          className="splash-blob absolute h-[54vmin] w-[54vmin] rounded-full"
          style={{
            right: "2%",
            top: "16%",
            background:
              "radial-gradient(circle, rgba(236,72,153,.22), transparent 68%)",
            opacity: 0.65,
            animationDelay: "-4s",
          }}
        />
        <span
          className="splash-blob absolute h-[58vmin] w-[58vmin] rounded-full"
          style={{
            left: "24%",
            bottom: "-20%",
            background:
              "radial-gradient(circle, rgba(251,191,36,.18), transparent 68%)",
            opacity: 0.55,
            animationDelay: "-8s",
          }}
        />

        {/* Điểm sáng cánh hoa hồng */}
        {petals.map((p, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-rose-300/70"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: p.size,
              height: p.size,
              animation: `splashTwinkle ${p.dur}s ease-in-out ${p.delay}s infinite`,
            }}
          />
        ))}
      </div>

      {/* ── Vòng quỹ đạo hồng phấn ───────────────────────────── */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: "min(78vmin, 400px)", aspectRatio: "1" }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="splash-ring absolute inset-0 rounded-full"
            style={{
              border: `1.5px solid rgba(244,63,94,${0.2 - i * 0.05})`,
              animationDuration: `${16 + i * 7}s`,
              animationDelay: `${-i * 5}s`,
              animationDirection: i % 2 === 0 ? "normal" : "reverse",
            }}
          />
        ))}
      </div>

      {/* ── Huy hiệu 🌸 Lớp 12A6 ────────────────────────────── */}
      <div className="relative z-10 flex flex-col items-center px-6">
        <div className="splash-mascot-in">
          <div className="splash-mascot-float flex h-28 w-28 flex-col items-center justify-center rounded-[32px] border border-rose-200/90 bg-white/85 shadow-xl shadow-rose-200/60 backdrop-blur-md">
            <span className="text-5xl leading-none" role="img" aria-label="Hoa anh đào">
              🌸
            </span>
            <span className="mt-1.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white shadow-sm">
              12A6
            </span>
          </div>
          <div
            aria-hidden
            className="splash-glow mx-auto -mt-2 h-4 w-24 rounded-[50%] blur-md"
            style={{
              background:
                "radial-gradient(closest-side, rgba(244,63,94,.45), transparent)",
            }}
          />
        </div>

        {/* ── Logo ────────────────────────────────────────────── */}
        <h1
          className="splash-word relative mt-6 select-none text-center text-4xl font-black tracking-tight sm:text-5xl"
          aria-label="A6Class"
        >
          {[..."A6Class"].map((ch, i) => (
            <span
              key={i}
              aria-hidden
              className="splash-letter inline-block"
              style={{
                animationDelay: `${360 + i * 65}ms`,
                background:
                  "linear-gradient(180deg, #be185d 0%, #e11d48 55%, #f43f5e 100%)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {ch}
            </span>
          ))}
          <span
            aria-hidden
            className="splash-shine pointer-events-none absolute inset-0"
          />
        </h1>

        <p className="splash-fade-in mt-1.5 text-[11px] font-bold uppercase tracking-[0.34em] text-rose-700/75 sm:text-xs">
          Ngôi nhà số của lớp 12A6
        </p>

        {/* ── Thanh tiến trình ─────────────────────────────────── */}
        <div
          className="splash-fade-in mt-7 w-[min(78vw,264px)]"
          style={{ animationDelay: "700ms" }}
        >
          <div
            role="progressbar"
            aria-valuenow={shownProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tiến trình tải"
            className="h-2 overflow-hidden rounded-full bg-rose-200/70 p-0.5 ring-1 ring-rose-200"
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${shownProgress}%`,
                background: "linear-gradient(90deg, #f43f5e, #ec4899, #fb7185)",
                boxShadow: "0 0 12px rgba(244,63,94,.45)",
                transition: "width 90ms linear",
              }}
            />
          </div>
          <p className="mt-2.5 text-center text-xs font-semibold tabular-nums text-rose-700/80">
            Đang mở ngôi nhà của lớp… {shownProgress}%
          </p>
        </div>
      </div>
    </div>
  );
}
