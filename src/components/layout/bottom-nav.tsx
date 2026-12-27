"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeArtIcon,
  ListArtIcon,
  FlowerArtIcon,
  RankArtIcon,
  ProfileArtIcon,
} from "@/components/ui/lotus-icons";
import { cn } from "@/lib/utils";
import { isActivePath } from "./nav-items";

const TABS = [
  { href: "/dashboard", label: "Trang chủ", Icon: HomeArtIcon },
  { href: "/students", label: "Học sinh", Icon: ListArtIcon },
  { href: "/praise", label: "Vườn Hoa", Icon: FlowerArtIcon },
  { href: "/weekly-ranking", label: "Xếp hạng", Icon: RankArtIcon },
  { href: "/my-space", label: "Cá nhân", Icon: ProfileArtIcon },
];

export function BottomNav() {
  const pathname = usePathname();
  const activeIndex = TABS.findIndex((t) => isActivePath(pathname, t.href));
  const hasActive = activeIndex >= 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(10px,env(safe-area-inset-bottom))] z-40 px-3 md:hidden">
      <nav
        aria-label="Điều hướng chính"
        className="tammi-glass pointer-events-auto relative mx-auto max-w-md rounded-full p-1"
      >
        <div className="relative grid grid-cols-5 items-center text-center">
          {/* Sliding Frosted-Glass Pill Indicator (GPU transform-only = 60fps!) */}
          {hasActive && (
            <span
              aria-hidden="true"
              style={{
                width: "20%",
                transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
              }}
              className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-gradient-to-b from-pink-100/95 via-pink-200/75 to-sky-100/75 shadow-[0_2px_0_rgba(244,114,182,0.35),inset_0_1.5px_0_rgba(255,255,255,0.95)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
            />
          )}

          {TABS.map((tab) => {
            const active = isActivePath(pathname, tab.href);
            const Icon = tab.Icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className="relative z-10 flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 transition-transform duration-150 active:scale-95"
              >
                <Icon
                  className={cn(
                    "size-[22px] shrink-0 transition-transform duration-200",
                    active ? "scale-110 -translate-y-0.5" : "opacity-85"
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] leading-tight tracking-tight transition-colors duration-200",
                    active ? "font-extrabold text-pink-600" : "font-medium text-slate-600"
                  )}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
