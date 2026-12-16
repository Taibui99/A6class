"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Sparkles, X } from "lucide-react";

export type ApprovalCelebrationData = {
  studentName: string;
  avatarUrl?: string | null;
  reason: string;
  delta: number;
  previousPoints: number;
  afterPoints: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
};

const FIREWORK_COLORS = ["#F472B6", "#EC4899", "#38BDF8", "#FDE047", "#FB7185", "#34D399"];

export function ApprovalCelebrationModal({
  data,
  onClose,
}: {
  data: ApprovalCelebrationData | null;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [displayPoints, setDisplayPoints] = useState(0);
  const [landed, setLanded] = useState(false);

  // Slot-machine random scramble before locking onto afterPoints with a bounce
  useEffect(() => {
    if (!data) return;
    setDisplayPoints(data.previousPoints);
    setLanded(false);

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplayPoints(data.afterPoints);
      setLanded(true);
      return;
    }

    const startTime = performance.now() + 200;
    const scrambleDuration = 760;
    const lockDuration = 220;
    let lastSwap = 0;
    let raf = 0;

    const minVal = Math.min(data.previousPoints, data.afterPoints);
    const maxVal = Math.max(data.previousPoints, data.afterPoints);
    const spread = Math.max(12, maxVal - minVal + 8);

    const tick = (now: number) => {
      if (now < startTime) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const elapsed = now - startTime;
      if (elapsed < scrambleDuration) {
        if (now - lastSwap >= 48) {
          lastSwap = now;
          const rand = Math.floor(minVal - 3 + Math.random() * (spread + 6));
          setDisplayPoints(rand);
        }
        raf = requestAnimationFrame(tick);
      } else if (elapsed < scrambleDuration + lockDuration) {
        const t = (elapsed - scrambleDuration) / lockDuration;
        const eased = 1 - Math.pow(1 - t, 3);
        const val = Math.round(
          data.previousPoints + (data.afterPoints - data.previousPoints) * eased
        );
        setDisplayPoints(val);
        raf = requestAnimationFrame(tick);
      } else {
        setDisplayPoints(data.afterPoints);
        setLanded(true);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [data]);

  // Lightweight 60fps Fireworks Canvas
  useEffect(() => {
    if (!data) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const particles: Particle[] = [];
    const spawnBurst = (cx: number, cy: number, count = 44) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 2.4 + Math.random() * 5.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          color: FIREWORK_COLORS[i % FIREWORK_COLORS.length],
          size: 2.2 + Math.random() * 2.8,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.008,
        });
      }
    };

    const w = window.innerWidth;
    const h = window.innerHeight;
    spawnBurst(w * 0.5, h * 0.34, 54);
    const timers = [
      setTimeout(() => spawnBurst(w * 0.25, h * 0.26, 42), 220),
      setTimeout(() => spawnBurst(w * 0.76, h * 0.28, 42), 420),
      setTimeout(() => spawnBurst(w * 0.36, h * 0.48, 36), 720),
      setTimeout(() => spawnBurst(w * 0.66, h * 0.45, 38), 960),
    ];

    let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.vx *= 0.985;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", resize);
    };
  }, [data]);

  useEffect(() => {
    if (!data) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data, onClose]);

  if (!data || typeof document === "undefined") return null;

  const initial = data.studentName.trim().split(" ").pop()?.charAt(0) ?? "A";
  const isPositive = data.delta >= 0;

  return createPortal(
    <div
      onClick={onClose}
      className="anim-backdrop fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Thông báo duyệt điểm"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="anim-celebrate-pop relative z-10 w-full max-w-sm overflow-hidden rounded-[32px] border border-pink-200/80 bg-white p-6 text-center shadow-[0_24px_60px_rgba(236,72,153,0.35)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-3.5 right-3.5 rounded-full bg-pink-50 p-1.5 text-slate-500 transition hover:bg-pink-100 hover:text-pink-600"
        >
          <X className="size-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 px-3.5 py-1 text-[11px] font-extrabold text-white shadow-xs">
          <Sparkles className="size-3.5" />
          <span>ĐÃ DUYỆT ĐIỂM THI ĐUA</span>
        </div>

        {/* Student Identity */}
        <div className="mt-4 flex flex-col items-center">
          {data.avatarUrl ? (
            <img
              src={data.avatarUrl}
              alt={data.studentName}
              className="size-16 rounded-full object-cover shadow-md ring-4 ring-pink-100"
            />
          ) : (
            <div className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 via-rose-400 to-amber-300 text-xl font-black text-white shadow-md ring-4 ring-pink-100">
              {initial}
            </div>
          )}
          <h3 className="mt-2.5 text-lg font-black text-slate-900">{data.studentName}</h3>
          <p className="mt-0.5 line-clamp-2 text-xs font-medium text-slate-500">
            {data.reason}
          </p>
        </div>

        {/* Score Journey: Before -> +Delta -> Animated After */}
        <div className="mt-5 grid grid-cols-3 items-center gap-2 rounded-3xl bg-gradient-to-br from-pink-50/90 via-amber-50/50 to-sky-50/90 p-3.5 ring-1 ring-pink-100">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Trước đó
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums text-slate-600">
              {data.previousPoints}đ
            </p>
          </div>

          <div className="flex flex-col items-center">
            <span
              className={`rounded-full px-3 py-1 text-sm font-black tabular-nums shadow-xs ${
                isPositive
                  ? "bg-gradient-to-r from-sky-400 to-emerald-400 text-white"
                  : "bg-rose-100 text-rose-700"
              }`}
            >
              {isPositive ? `+${data.delta}đ` : `${data.delta}đ`}
            </span>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-pink-500">
              Sau duyệt
            </p>
            <p
              className={`mt-0.5 text-2xl font-black tabular-nums transition-transform ${
                landed
                  ? "anim-score-land text-pink-600"
                  : "text-slate-900"
              }`}
            >
              {displayPoints}đ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="locket-press mt-5 w-full rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-sky-400 py-3 text-xs font-extrabold text-white shadow-md transition hover:brightness-105"
        >
          Tuyệt vời!
        </button>
      </div>
    </div>,
    document.body
  );
}
