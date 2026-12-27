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

    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex min-h-[42px] items-center gap-2.5 rounded-2xl px-3 py-2 text-[13px] transition-colors duration-150 active:scale-[0.98]",
          active
            ? "glass-btn-pink font-bold text-white"
            : "font-medium text-slate-700 hover:bg-white/65 hover:text-pink-600"
        )}
      >
        {ArtIcon ? (
          <ArtIcon
            className={cn(
              "size-6 shrink-0 transition-transform duration-150 group-hover:scale-105",
              active && "scale-105"
            )}
          />
        ) : (
          <FallbackIcon
            className={cn("size-[17px] shrink-0", active ? "text-white" : "text-slate-400")}
            aria-hidden
          />
        )}
        <span className="flex-1 truncate">{tab.shortLabel}</span>
        {isPraise && !active && (
          <span className="rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
            Hot
          </span>
        )}
        {tab.href === "/approvals" && isTeacher && pendingCount > 0 && (
          <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950 tabular-nums">
            {pendingCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav className="flex flex-col gap-4" aria-label="Điều hướng chính">
      <div className="space-y-1">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-pink-500">
          Không gian chính
        </p>
        {primaryTabs.map(renderLink)}
      </div>

      <div className="space-y-1">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-sky-600">
          Tiện ích &amp; Quản lý
        </p>
        {utilityTabs.map(renderLink)}
      </div>
    </nav>
  );
}
