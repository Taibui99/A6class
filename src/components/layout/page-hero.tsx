import type { ReactNode } from "react";

export function PageHero({
  badge,
  title,
  subtitle,
  right,
}: {
  badge: string;
  title: string;
  subtitle: string;
  right?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-rose-200/80 bg-gradient-to-r from-rose-100/90 via-pink-50 to-amber-50/80 p-5 shadow-xs sm:p-6">
      <div className="pointer-events-none absolute -right-8 -top-8 size-36 rounded-full bg-rose-300/25 blur-2xl" />
      <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white/90 px-3 py-1 text-[11px] font-black text-rose-600">
            {badge}
          </div>
          <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
            {title}
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">{subtitle}</p>
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </div>
  );
}
