"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Trophy,
  Plus,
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

  const primaryHrefs = ["/dashboard", "/students", "/weekly-ranking"];

  const extraItems = navItems.filter(
    (item) => !primaryHrefs.includes(item.href)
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

      {/* Cake-style Bottom Bar with Center Lotus Pink+Amber Highlight Button */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-pink-100/80 bg-white/95 px-2 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden">
        <nav className="mx-auto grid max-w-md grid-cols-5 items-center text-center">
          <Link
            href="/dashboard"
            aria-current={isActivePath(pathname, "/dashboard") ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
              isActivePath(pathname, "/dashboard") ? "text-pink-600" : "text-slate-400"
            )}
          >
            <LayoutDashboard className="size-[19px] shrink-0" aria-hidden />
            <span>Trang chủ</span>
          </Link>

          <Link
            href="/students"
            aria-current={isActivePath(pathname, "/students") ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
              isActivePath(pathname, "/students") ? "text-pink-600" : "text-slate-400"
            )}
          >
            <Users className="size-[19px] shrink-0" aria-hidden />
            <span>Học sinh</span>
          </Link>

          <Link
            href="/students"
            className="-mt-4 flex flex-col items-center justify-center gap-0.5 transition active:scale-90"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 via-rose-400 to-amber-300 text-white shadow-[0_6px_16px_rgba(244,114,182,0.4)]">
              <Plus className="size-5 stroke-[2.5]" aria-hidden />
            </span>
            <span className="text-[11px] font-bold text-pink-600">Chấm</span>
          </Link>

          <Link
            href="/weekly-ranking"
            aria-current={isActivePath(pathname, "/weekly-ranking") ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
              isActivePath(pathname, "/weekly-ranking") ? "text-pink-600" : "text-slate-400"
            )}
          >
            <Trophy className="size-[19px] shrink-0" aria-hidden />
            <span>Xếp hạng</span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
              menuOpen ? "text-pink-600" : "text-slate-400"
            )}
          >
            <LayoutGrid className="size-[19px] shrink-0" aria-hidden />
            <span>Tiện ích</span>
          </button>
        </nav>
      </div>
    </>
  );
}
