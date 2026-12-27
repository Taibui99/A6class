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
            ? "bg-rose-500/12 font-bold text-rose-600 shadow-[inset_0_0_0_1px_rgba(225,29,72,0.14)]"
            : "font-medium text-slate-700 hover:bg-slate-900/[0.04] hover:text-slate-900"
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
            className={cn("size-[17px] shrink-0", active ? "text-rose-500" : "text-slate-400")}
            aria-hidden
          />
        )}
        <span className="flex-1 truncate">{tab.shortLabel}</span>
        {isPraise && !active && (
          <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
            Hot
          </span>
        )}
        {tab.href === "/approvals" && isTeacher && pendingCount > 0 && (
          <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
            {pendingCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav className="flex flex-col gap-4" aria-label="Điều hướng chính">
      <div className="space-y-1">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
          Không gian chính
        </p>
        {primaryTabs.map(renderLink)}
      </div>

      <div className="space-y-1">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
          Tiện ích &amp; Quản lý
        </p>
        {utilityTabs.map(renderLink)}
      </div>
    </nav>
  );
}
