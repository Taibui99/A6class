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
    <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center sm:rounded-2xl sm:border sm:border-slate-200/70 sm:bg-white sm:p-4 sm:shadow-2xs">
      <div className="min-w-0">
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-rose-500">
          {badge}
        </span>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
