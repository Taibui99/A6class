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

export function BottomNav() {
  const pathname = usePathname();

  const leftTabs = [
    { href: "/dashboard", label: "Trang chủ", Icon: HomeArtIcon },
    { href: "/students", label: "Học sinh", Icon: ListArtIcon },
  ];

  const rightTabs = [
    { href: "/weekly-ranking", label: "Xếp hạng", Icon: RankArtIcon },
    { href: "/my-space", label: "Cá nhân", Icon: ProfileArtIcon },
  ];

  const renderTab = (tab: (typeof leftTabs)[number]) => {
    const active = isActivePath(pathname, tab.href);
    const Icon = tab.Icon;
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex flex-col items-center justify-center gap-0.5 py-0.5 transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
          active ? "scale-105 text-pink-600" : "scale-95 text-slate-400 opacity-85"
        )}
      >
        <span
          className={cn(
            "flex items-center justify-center rounded-2xl transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
            active
              ? "size-9 -translate-y-1.5 bg-pink-100/90 ring-1 ring-pink-200 shadow-2xs"
              : "size-7 translate-y-0 bg-transparent"
          )}
        >
          <Icon className={cn("shrink-0 transition-all", active ? "size-6" : "size-[22px]")} />
        </span>
        <span className={cn("text-[10px] leading-tight", active ? "font-bold" : "font-medium")}>
          {tab.label}
        </span>
      </Link>
    );
  };

  const praiseActive = isActivePath(pathname, "/praise");

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-pink-100/80 bg-white/95 px-2 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 md:hidden">
      <nav className="mx-auto grid max-w-md grid-cols-5 items-end text-center">
        {leftTabs.map(renderTab)}

        {/* Prominent Center Highlight: Vườn Hoa */}
        <Link
          href="/praise"
          aria-current={praiseActive ? "page" : undefined}
          className="group flex flex-col items-center justify-center gap-0.5 py-0.5 transition active:scale-95"
        >
          <span
            className={cn(
              "lotus-float-slow flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 via-rose-400 to-sky-400 p-0.5 text-white shadow-[0_8px_20px_rgba(236,72,153,0.42)] ring-4 ring-white transition-transform duration-200 group-hover:scale-105",
              praiseActive && "scale-105 ring-pink-100"
            )}
          >
            <span className="flex size-full items-center justify-center rounded-[14px] bg-white/95">
              <FlowerArtIcon className="size-7" />
            </span>
          </span>
          <span className="text-[10px] font-extrabold leading-tight text-pink-600">
            Vườn Hoa
          </span>
        </Link>

        {rightTabs.map(renderTab)}
      </nav>
    </div>
  );
}
