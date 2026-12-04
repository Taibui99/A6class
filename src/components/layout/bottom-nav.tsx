"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Trophy,
  LayoutDashboard,
  Users,
  UserCircle2,
  LayoutGrid,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { navItems, isActivePath } from "./nav-items";

export function BottomNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const primaryItems = [
    { href: "/dashboard", label: "Trang chủ", icon: LayoutDashboard },
    { href: "/students", label: "Học sinh", icon: Users },
    { href: "/weekly-ranking", label: "Xếp hạng", icon: Trophy },
    { href: "/my-space", label: "Cá nhân", icon: UserCircle2 },
  ];

  const extraItems = navItems.filter(
    (item) => !primaryItems.some((p) => p.href === item.href)
  );

  return (
    <>
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-900/35 p-3 backdrop-blur-xs md:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full rounded-3xl border border-pink-200 bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-pink-100 pb-2.5">
              <span className="text-sm font-extrabold text-[#173B82]">
                🌸 Chức năng Lớp 12A6
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-pink-50"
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
                      "flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition",
                      active
                        ? "border-rose-300 bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white"
                        : "border-pink-100 bg-pink-50/50 text-slate-700 hover:bg-pink-100/70"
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

      <div className="fixed inset-x-3 bottom-2.5 z-40 rounded-full border border-rose-200/80 bg-white/90 px-2 shadow-[0_8px_28px_rgba(236,72,153,0.18)] backdrop-blur-xl md:hidden">
        <nav className="grid h-14 grid-cols-5 items-center">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = isActivePath(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-all",
                  isActive ? "scale-105 text-rose-600" : "text-slate-400"
                )}
              >
                <Icon
                  className={cn("size-4 shrink-0", isActive ? "stroke-[2.5]" : "stroke-[1.9]")}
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
              "flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-all",
              menuOpen ? "scale-105 text-rose-600" : "text-slate-400"
            )}
          >
            <LayoutGrid className="size-4 shrink-0 stroke-[1.9]" aria-hidden />
            <span className="truncate">Menu</span>
          </button>
        </nav>
      </div>
    </>
  );
}
