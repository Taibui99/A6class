"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { HOME_PATH } from "@/lib/home";
import { cn } from "@/lib/utils";
import { isActivePath, navItems } from "@/components/layout/nav-items";

/**
 * Sidebar navy cho desktop — theo cấu trúc demo: Tổng quan, Học sinh,
 * Điểm danh, Thi đua, Việc lớp, Thời khóa biểu, Thông báo, Công cụ
 * (+ Dữ liệu lớp cho giáo viên). Lọc teacher như NavTabs cũ.
 * Mục đang xem = viên thuốc gradient teal→xanh phát sáng nhẹ.
 */
export function SidebarNav({ isTeacher }: { isTeacher?: boolean }) {
  const pathname = usePathname();

  const tabs = navItems.filter((item) => !item.teacherOnly || isTeacher);

  const primaryHrefs = ["/dashboard", "/students", "/weekly-ranking", "/my-space"];
  const primaryTabs = tabs.filter((t) => primaryHrefs.includes(t.href));
  const utilityTabs = tabs.filter((t) => !primaryHrefs.includes(t.href));

  const renderLink = (tab: (typeof tabs)[number]) => {
    const Icon = tab.icon;
    const active = isActivePath(pathname, tab.href);
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition-all",
          active
            ? "bg-gradient-to-r from-pink-50 via-rose-50/70 to-sky-50 font-bold text-pink-600 ring-1 ring-pink-200/70"
            : "font-medium text-slate-600 hover:bg-pink-50/40 hover:text-slate-900"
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
