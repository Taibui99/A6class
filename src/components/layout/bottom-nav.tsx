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

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(10px,env(safe-area-inset-bottom))] z-40 px-3 md:hidden">
      <nav
        aria-label="Điều hướng chính"
        className="tammi-glass pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center rounded-full px-1.5 py-1 text-center"
      >
        {TABS.map((tab) => {
          const active = isActivePath(pathname, tab.href);
          const Icon = tab.Icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 transition-colors duration-200 active:scale-95",
                active
                  ? "bg-gradient-to-br from-pink-500/20 via-rose-400/15 to-sky-400/15 text-pink-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(236,72,153,0.16)]"
                  : "text-slate-600 hover:bg-white/50 hover:text-slate-900"
              )}
            >
              <Icon
                className={cn(
                  "size-[22px] shrink-0 transition-transform duration-200",
                  active && "scale-105"
                )}
              />
              <span
                className={cn(
                  "text-[10px] leading-tight tracking-tight",
                  active ? "font-extrabold text-pink-600" : "font-medium text-slate-600"
                )}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
