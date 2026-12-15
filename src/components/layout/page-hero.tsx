import type { ReactNode } from "react";

/**
 * Apple / Linear Large Title header — sits directly on the canvas with
 * crisp hierarchy, zero heavy outer box, and optional right action.
 */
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
    <div className="flex flex-col justify-between gap-3 px-0.5 pb-1 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-rose-500">
          {badge}
        </p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
          {title}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
