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

  return (
    <nav className="flex flex-col gap-1" aria-label="Điều hướng chính">
      <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
        Menu lớp học
      </p>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = isActivePath(pathname, tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-colors",
              active
                ? "bg-rose-50 font-semibold text-rose-600"
                : "font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
            )}
          >
            <Icon
              className={cn("size-[18px] shrink-0", active ? "text-rose-500" : "text-slate-400")}
              aria-hidden
            />
            <span className="truncate">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
