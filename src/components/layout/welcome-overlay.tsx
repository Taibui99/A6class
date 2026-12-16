"use client";

import { useEffect, useState } from "react";

// Resets on every full page load / reload, but stays true across in-app <Link> navigations
let hasWelcomedThisLoad = false;

/**
 * 60fps GPU-only Welcome Animation shown on every web load/re-entry.
 * Waits for document load + fonts + extra CPU/GPU settle delay on low-end phones
 * before playing, so animations never get skipped or cut off.
 */
export function WelcomeOverlay() {
  const [phase, setPhase] = useState<"WAIT" | "PLAY" | "FADE_OUT" | "DONE">(() =>
    hasWelcomedThisLoad ? "DONE" : "WAIT"
  );

  useEffect(() => {
    if (hasWelcomedThisLoad) {
      setPhase("DONE");
      return;
    }
    try {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        hasWelcomedThisLoad = true;
        setPhase("DONE");
        return;
      }
    } catch {
      // ignore
    }

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let t1: ReturnType<typeof setTimeout> | undefined;
    let t2: ReturnType<typeof setTimeout> | undefined;

    const startAnimation = () => {
      if (cancelled) return;
      // Wait 2 paint frames + 420ms settle pause so weak mobile CPUs finish hydrating first
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          if (cancelled) return;
          settleTimer = setTimeout(() => {
            if (cancelled) return;
            setPhase("PLAY");
            t1 = setTimeout(() => {
              if (!cancelled) setPhase("FADE_OUT");
            }, 2600);
            t2 = setTimeout(() => {
              if (cancelled) return;
              hasWelcomedThisLoad = true;
              setPhase("DONE");
            }, 2950);
          }, 420);
        });
      });
    };

    const waitForLoad = async () => {
      if (document.readyState !== "complete") {
        await new Promise<void>((resolve) => {
          const onLoad = () => {
            window.removeEventListener("load", onLoad);
            resolve();
          };
          window.addEventListener("load", onLoad, { once: true });
          setTimeout(resolve, 2500);
        });
      }
      if (document.fonts?.ready) {
        await Promise.race([
          document.fonts.ready.then(() => undefined),
          new Promise<void>((resolve) => setTimeout(resolve, 900)),
        ]);
      }
      startAnimation();
    };

    void waitForLoad();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (settleTimer) clearTimeout(settleTimer);
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, []);

  const skip = () => {
    hasWelcomedThisLoad = true;
    setPhase("DONE");
  };

  if (phase === "DONE") return null;

  return (
    <div
      onClick={skip}
      className={`fixed inset-0 z-[140] flex h-[100dvh] w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#FFF8FB] px-4 py-6 text-center select-none sm:px-6 ${
        phase === "FADE_OUT" ? "locket-splash-out pointer-events-none" : ""
      }`}
      style={{
        backgroundImage:
          "radial-gradient(circle at 18% 18%, rgba(251, 207, 232, 0.55) 0%, transparent 48%), radial-gradient(circle at 84% 82%, rgba(186, 230, 253, 0.55) 0%, transparent 48%), radial-gradient(circle at 80% 20%, rgba(254, 243, 199, 0.5) 0%, transparent 42%)",
      }}
    >
      {/* Waiting state while page & fonts finish loading */}
      {phase === "WAIT" ? (
        <div className="flex flex-col items-center gap-4">
          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-white p-1.5 shadow-lg shadow-pink-200/60 ring-2 ring-pink-200/70">
            <img
              src="/logo-a6.jpg?v=3"
              alt="A6Class"
              className="h-full w-full rounded-[18px] object-cover"
            />
          </div>
          <span className="rounded-full bg-white/90 px-4 py-1.5 text-xs font-bold text-rose-500 shadow-sm ring-1 ring-pink-100">
            Đang mở ngôi nhà 12A6...
          </span>
        </div>
      ) : (
        <div className="relative flex w-full max-w-[340px] flex-col items-center sm:max-w-lg">
          {/* Decorative GPU-only SVG Lotus & Sparkles */}
          <svg
            aria-hidden="true"
            viewBox="0 0 40 40"
            style={{ "--sticker-tilt": "-12deg", animationDelay: "120ms" } as React.CSSProperties}
            className="locket-sticker-pop pointer-events-none absolute -top-4 left-2 h-8 w-8 text-pink-400 sm:-left-6 sm:h-10 sm:w-10"
            fill="currentColor"
          >
            <path d="M20 4c2.8 6.4 7.6 11.2 14 14-6.4 2.8-11.2 7.6-14 14-2.8-6.4-7.6-11.2-14-14 6.4-2.8 11.2-7.6 14-14z" />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 40 40"
            style={{ "--sticker-tilt": "14deg", animationDelay: "220ms" } as React.CSSProperties}
            className="locket-sticker-pop pointer-events-none absolute top-6 right-2 h-7 w-7 text-sky-400 sm:-right-4 sm:h-9 sm:w-9"
            fill="currentColor"
          >
            <path d="M20 35s-11.5-7.4-14.5-14.2C3.4 15.8 6.4 10 12 10c3.3 0 6 1.8 8 4.4C22 11.8 24.7 10 28 10c5.6 0 8.6 5.8 6.5 10.8C31.5 27.6 20 35 20 35z" />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 40 40"
            style={{ "--sticker-tilt": "10deg", animationDelay: "320ms" } as React.CSSProperties}
            className="locket-sticker-pop pointer-events-none absolute bottom-12 left-3 h-7 w-7 text-amber-400 sm:-left-4 sm:h-9 sm:w-9"
            fill="currentColor"
          >
            <path d="M20 5l4.2 9.4 10.3 1.2-7.6 6.9 2 10.1L20 27.6l-8.9 5 2-10.1-7.6-6.9 10.3-1.2z" />
          </svg>

          {/* Top Class Pill + Real Logo */}
          <div
            style={{ "--sticker-tilt": "0deg", animationDelay: "20ms" } as React.CSSProperties}
            className="locket-sticker-pop mb-4 flex flex-col items-center gap-3"
          >
            <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-pink-400 via-sky-300 to-amber-300 p-1 shadow-xl shadow-pink-200/70 sm:h-24 sm:w-24">
              <img
                src="/logo-a6.jpg?v=3"
                alt="A6Class"
                className="h-full w-full rounded-[20px] object-cover"
              />
            </div>
            <span className="rounded-full bg-white/95 px-3.5 py-1 text-[11px] font-extrabold tracking-wide text-slate-600 shadow-sm ring-1 ring-pink-100 sm:text-xs">
              Lớp 12A6 · Ngôi nhà số
            </span>
          </div>

          {/* Responsive Words (never clipped on small mobile screens) */}
          <div className="flex w-full flex-col items-center gap-2 sm:gap-2.5">
            <span
              style={{ "--word-tilt": "-2.5deg", animationDelay: "90ms" } as React.CSSProperties}
              className="locket-word-pop text-[clamp(2rem,9.5vw,3.75rem)] leading-tight font-black tracking-tight text-pink-500"
            >
              Welcome
            </span>
            <span
              style={{ "--word-tilt": "1.5deg", animationDelay: "210ms" } as React.CSSProperties}
              className="locket-word-pop max-w-full text-[clamp(1.2rem,5.4vw,2.25rem)] leading-snug font-extrabold tracking-tight text-rose-500"
            >
              Chào mừng đến ngôi nhà
            </span>
            <span
              style={{ "--word-tilt": "-1.5deg", animationDelay: "330ms" } as React.CSSProperties}
              className="locket-word-pop mt-0.5 rounded-full bg-amber-100 px-6 py-1 text-[clamp(1.65rem,7.5vw,3rem)] leading-tight font-black tracking-wide text-amber-600 shadow-sm ring-1 ring-amber-200/80"
            >
              12A6!
            </span>
          </div>

          <p className="mt-7 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Chạm để vào ngay
          </p>
        </div>
      )}
    </div>
  );
}
