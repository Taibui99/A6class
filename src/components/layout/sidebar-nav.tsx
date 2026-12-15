"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { isActivePath, navItems } from "@/components/layout/nav-items";

export function SidebarNav({ isTeacher }: { isTeacher?: boolean }) {
  const pathname = usePathname();

  const tabs = navItems.filter((item) => !item.teacherOnly || isTeacher);

  const primaryHrefs = ["/dashboard", "/students", "/praise", "/weekly-ranking", "/my-space"];
  const primaryTabs = tabs.filter((t) => primaryHrefs.includes(t.href));
  const utilityTabs = tabs.filter((t) => !primaryHrefs.includes(t.href));

  const renderLink = (tab: (typeof tabs)[number]) => {
    const Icon = tab.icon;
    const active = isActivePath(pathname, tab.href);
    const isPraise = tab.href === "/praise";

    if (isPraise) {
      return (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13px] transition-all",
            active
              ? "bg-gradient-to-r from-pink-500 to-rose-500 font-bold text-white shadow-sm"
              : "bg-gradient-to-r from-pink-100/80 via-rose-50 to-sky-50 font-bold text-pink-600 ring-1 ring-pink-200/80 hover:brightness-98"
          )}
        >
          <span className="flex items-center gap-2.5 truncate">
            <Icon className={cn("size-[17px] shrink-0", active ? "text-white" : "text-pink-500")} aria-hidden />
            <span className="truncate">{tab.shortLabel}</span>
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-extrabold",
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
          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-all",
          active
            ? "bg-white font-bold text-pink-600 shadow-xs ring-1 ring-pink-200/80"
            : "font-medium text-slate-700 hover:bg-white/60 hover:text-slate-900"
        )}
      >
        <Icon
          className={cn("size-[17px] shrink-0", active ? "text-pink-500" : "text-slate-400")}
          aria-hidden
        />
        <span className="truncate">{tab.shortLabel}</span>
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
