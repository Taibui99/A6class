"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { isActivePath, navItems } from "@/components/layout/nav-items";
import {
  HomeArtIcon,
  ProfileArtIcon,
  ListArtIcon,
  FlowerArtIcon,
  RankArtIcon,
  GameArtIcon,
  ApproveArtIcon,
  StatsArtIcon,
  AdminArtIcon,
} from "@/components/ui/lotus-icons";

const NAV_ART_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "/dashboard": HomeArtIcon,
  "/my-space": ProfileArtIcon,
  "/students": ListArtIcon,
  "/praise": FlowerArtIcon,
  "/weekly-ranking": RankArtIcon,
  "/game-duties": GameArtIcon,
  "/approvals": ApproveArtIcon,
  "/stats": StatsArtIcon,
  "/admin": AdminArtIcon,
};

export function SidebarNav({
  isTeacher,
  pendingCount = 0,
}: {
  isTeacher?: boolean;
  pendingCount?: number;
}) {
  const pathname = usePathname();

  const tabs = navItems.filter((item) => !item.teacherOnly || isTeacher);

  const primaryHrefs = ["/dashboard", "/students", "/praise", "/weekly-ranking", "/my-space"];
  const primaryTabs = tabs.filter((t) => primaryHrefs.includes(t.href));
  const utilityTabs = tabs.filter((t) => !primaryHrefs.includes(t.href));

  const renderLink = (tab: (typeof tabs)[number]) => {
    const FallbackIcon = tab.icon;
    const ArtIcon = NAV_ART_ICONS[tab.href];
    const active = isActivePath(pathname, tab.href);
    const isPraise = tab.href === "/praise";

    if (isPraise) {
      return (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] transition-all duration-200 hover:translate-x-0.5 active:scale-[0.97]",
            active
              ? "bg-gradient-to-r from-pink-500 to-rose-500 font-bold text-white shadow-sm"
              : "bg-gradient-to-r from-pink-100/80 via-rose-50 to-sky-50 font-bold text-pink-600 ring-1 ring-pink-200/80 hover:brightness-98"
          )}
        >
          <span className="flex items-center gap-2.5 truncate">
            {ArtIcon ? (
              <ArtIcon className="size-6 shrink-0 drop-shadow-2xs transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3" />
            ) : (
              <FallbackIcon className={cn("size-[17px] shrink-0", active ? "text-white" : "text-pink-500")} aria-hidden />
            )}
            <span className="truncate">{tab.shortLabel}</span>
          </span>
          <span
            className={cn(
              "lotus-badge-pulse rounded-full px-2 py-0.5 text-[10px] font-extrabold",
              active ? "bg-white/25 text-white" : "bg-pink-500 text-white"
            )}
          >
            Hot
          </span>
        </Link>
      );
    }

    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-all duration-200 hover:translate-x-0.5 active:scale-[0.97]",
          active
            ? "bg-white font-bold text-pink-600 shadow-xs ring-1 ring-pink-200/80"
            : "font-medium text-slate-700 hover:bg-white/60 hover:text-slate-900"
        )}
      >
        {ArtIcon ? (
          <ArtIcon
            className={cn(
              "size-6 shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3",
              active && "scale-105"
            )}
          />
        ) : (
          <FallbackIcon
            className={cn("size-[17px] shrink-0", active ? "text-pink-500" : "text-slate-400")}
            aria-hidden
          />
        )}
        <span className="flex-1 truncate">{tab.shortLabel}</span>
        {tab.href === "/approvals" && isTeacher && pendingCount > 0 && (
          <span className="lotus-badge-pulse rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
            {pendingCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav className="flex flex-col gap-4" aria-label="Điều hướng chính">
      <div className="space-y-1">
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-pink-400">
          Không gian chính
        </p>
        {primaryTabs.map(renderLink)}
      </div>

      <div className="space-y-1">
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-sky-500/80">
          Tiện ích &amp; Quản lý
        </p>
        {utilityTabs.map(renderLink)}
      </div>
    </nav>
  );
}
