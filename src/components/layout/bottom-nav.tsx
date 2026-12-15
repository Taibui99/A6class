"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Trophy,
  LayoutDashboard,
  Users,
  Gamepad2,
  LayoutGrid,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { navItems, isActivePath } from "./nav-items";

export function BottomNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const primaryItems = [
    { href: "/dashboard", label: "Trang chủ", icon: LayoutDashboard },
    { href: "/students", label: "Học sinh", icon: Users },
    { href: "/weekly-ranking", label: "Xếp hạng", icon: Trophy },
    { href: "/game-duties", label: "Trò chơi", icon: Gamepad2 },
  ];

  const extraItems = navItems.filter(
    (item) => !primaryItems.some((p) => p.href === item.href)
  );

  return (
    <>
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/40 md:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Tiện ích lớp 12A6"
            className="w-full rounded-t-3xl bg-white p-4 pb-[calc(20px+env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-sm font-bold text-slate-900">Tiện ích lớp 12A6</span>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setMenuOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {extraItems.map((item) => {
                const Icon = item.icon;
                const active = isActivePath(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-xs font-semibold transition",
                      active
                        ? "border-rose-200 bg-rose-50 text-rose-600"
                        : "border-slate-100 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{item.shortLabel}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Floating Native Mobile Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(10px+env(safe-area-inset-bottom))] md:hidden">
        <nav className="pointer-events-auto mx-auto grid h-[60px] max-w-md grid-cols-5 items-center rounded-2xl border border-zinc-200/80 bg-white/95 px-1.5 shadow-[0_8px_30px_rgba(24,24,27,0.08)] backdrop-blur-xl">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = isActivePath(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-all active:scale-95",
                  isActive ? "bg-rose-50 text-rose-600" : "text-zinc-400 hover:text-zinc-700"
                )}
              >
                <Icon
                  className={cn("size-[18px] shrink-0", isActive ? "stroke-[2.3]" : "stroke-[1.8]")}
                  aria-hidden
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-all active:scale-95",
              menuOpen ? "bg-rose-50 text-rose-600" : "text-zinc-400 hover:text-zinc-700"
            )}
          >
            <LayoutGrid className="size-[18px] shrink-0 stroke-[1.8]" aria-hidden />
            <span className="truncate">Thêm</span>
          </button>
        </nav>
      </div>
    </>
  );
}
