"use client";

import { useEffect, useState } from "react";

/**
 * 60fps GPU-only Welcome Animation shown once per visit/login:
 * "Welcome / Chào mừng đến ngôi nhà / 12A6!"
 */
export function WelcomeOverlay() {
  const [phase, setPhase] = useState<"IDLE" | "PLAY" | "FADE_OUT" | "DONE">("IDLE");

  useEffect(() => {
    try {
      if (sessionStorage.getItem("a6_app_welcomed") === "1") {
        setPhase("DONE");
        return;
      }
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        sessionStorage.setItem("a6_app_welcomed", "1");
        setPhase("DONE");
        return;
      }
    } catch {
      // ignore storage errors
    }

    let t1: ReturnType<typeof setTimeout>;
    let t2: ReturnType<typeof setTimeout>;
    const raf = requestAnimationFrame(() => {
      setPhase("PLAY");
      t1 = setTimeout(() => setPhase("FADE_OUT"), 1150);
      t2 = setTimeout(() => {
        try {
          sessionStorage.setItem("a6_app_welcomed", "1");
        } catch {
          // ignore
        }
        setPhase("DONE");
      }, 1480);
    });

    return () => {
      cancelAnimationFrame(raf);
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, []);

  const skip = () => {
    try {
      sessionStorage.setItem("a6_app_welcomed", "1");
    } catch {
      // ignore
    }
    setPhase("DONE");
  };

  if (phase === "DONE" || phase === "IDLE") return null;

  return (
    <div
      onClick={skip}
      className={`fixed inset-0 z-[140] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#FFF8FB] px-6 text-center select-none ${
        phase === "FADE_OUT" ? "locket-splash-out pointer-events-none" : ""
      }`}
    >
      <div className="flex flex-col items-center gap-2.5 sm:gap-3">
        <span
          style={{ "--word-tilt": "-3deg", animationDelay: "30ms" } as React.CSSProperties}
          className="locket-word-pop text-4xl font-black tracking-tight text-pink-500 sm:text-6xl"
        >
          Welcome
        </span>
        <span
          style={{ "--word-tilt": "2deg", animationDelay: "150ms" } as React.CSSProperties}
          className="locket-word-pop text-2xl font-extrabold tracking-tight text-rose-500 sm:text-4xl"
        >
          Chào mừng đến ngôi nhà
        </span>
        <span
          style={{ "--word-tilt": "-2deg", animationDelay: "270ms" } as React.CSSProperties}
          className="locket-word-pop rounded-full bg-amber-100 px-7 py-1 text-3xl font-black tracking-wide text-amber-600 sm:text-5xl"
        >
          12A6!
        </span>
      </div>
      <p className="mt-9 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
        Chạm để vào ngay
      </p>
    </div>
  );
}
