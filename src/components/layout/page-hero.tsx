import type { ReactNode } from "react";

/**
 * Clean editorial header — soft rose eyebrow, crisp title, generous breathing room.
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
    <div className="flex flex-col justify-between gap-3 pb-2 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-rose-500">
          {badge}
        </p>
        <h1 className="mt-1 text-[22px] font-bold tracking-tight text-zinc-900 sm:text-[26px]">
          {title}
        </h1>
        <p className="mt-1 text-[13px] text-zinc-500">{subtitle}</p>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
