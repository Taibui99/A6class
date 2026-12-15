"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Trophy,
  UserCircle2,
  LayoutGrid,
  X,
  PlusCircle,
} from "lucide-react";
import {
  ApproveArtIcon,
  FlowerArtIcon,
  StatsArtIcon,
  GameArtIcon,
  AdminArtIcon,
} from "@/components/ui/lotus-icons";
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

  const primaryHrefs = ["/dashboard", "/students", "/weekly-ranking", "/my-space"];

  const extraItems = navItems.filter(
    (item) => !primaryHrefs.includes(item.href)
  );

  const tabs = [
    { href: "/dashboard", label: "Trang chủ", Icon: LayoutDashboard },
    { href: "/students", label: "Học sinh", Icon: Users },
    { href: "/weekly-ranking", label: "Xếp hạng", Icon: Trophy },
    { href: "/my-space", label: "Cá nhân", Icon: UserCircle2 },
  ];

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
            className="anim-sheet w-full rounded-t-3xl border-t border-pink-100 bg-gradient-to-b from-pink-50/70 via-white to-white p-5 pb-[calc(22px+env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-pink-200" />
            <div className="mb-4 flex items-center justify-between px-1">
              <div>
                <span className="text-sm font-bold text-slate-900">Tiện ích lớp 12A6</span>
                <p className="text-[11px] text-slate-500">Chọn nhanh tính năng</p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setMenuOpen(false)}
                className="rounded-full bg-white p-1.5 text-slate-400 ring-1 ring-pink-100 hover:text-pink-600"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-x-2 gap-y-4 text-center">
              {extraItems.map((item) => {
                const active = isActivePath(pathname, item.href);
                const ArtIcon =
                  item.href === "/praise"
                    ? FlowerArtIcon
                    : item.href === "/game-duties"
                      ? GameArtIcon
                      : item.href === "/approvals"
                        ? ApproveArtIcon
                        : item.href === "/stats"
                          ? StatsArtIcon
                          : AdminArtIcon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="group flex flex-col items-center gap-1.5 transition active:scale-95"
                  >
                    <span
                      className={cn(
                        "flex size-12 items-center justify-center rounded-2xl bg-white shadow-[0_2px_10px_rgba(244,114,182,0.14)] ring-1 transition-transform duration-150 group-hover:-translate-y-0.5",
                        active ? "ring-2 ring-pink-400" : "ring-pink-100/80"
                      )}
                    >
                      <ArtIcon className="size-7" />
                    </span>
                    <span
                      className={cn(
                        "w-full truncate text-[11px]",
                        active ? "font-bold text-pink-600" : "font-semibold text-slate-700"
                      )}
                    >
                      {item.shortLabel}
                    </span>
                  </Link>
                );
              })}
            </div>

            <Link
              href="/students"
              onClick={() => setMenuOpen(false)}
              className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 py-3 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
            >
              <PlusCircle className="size-4" />
              <span>Mở Sổ điểm &amp; Chấm ngay</span>
            </Link>
          </div>
        </div>
      )}

      {/* Smooth Morphing Mobile Bottom Bar: active tab rises smoothly, inactive tabs shrink */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-pink-100/80 bg-white px-2 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 md:hidden">
        <nav className="mx-auto grid max-w-md grid-cols-5 items-end text-center">
          {tabs.map((tab) => {
            const active = !menuOpen && isActivePath(pathname, tab.href);
            const Icon = tab.Icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-0.5 transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
                  active ? "scale-105 text-pink-600" : "scale-90 text-slate-400 opacity-80"
                )}
              >
                <span
                  className={cn(
                    "flex items-center justify-center rounded-2xl transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
                    active
                      ? "size-10 -translate-y-2.5 bg-gradient-to-br from-pink-400 via-rose-400 to-amber-300 text-white shadow-[0_6px_16px_rgba(244,114,182,0.38)]"
                      : "size-7 translate-y-0 bg-transparent text-slate-400"
                  )}
                >
                  <Icon className="size-[19px] shrink-0" aria-hidden />
                </span>
                <span className={cn("text-[10px] leading-tight", active ? "font-bold" : "font-medium")}>
                  {tab.label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-0.5 transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
              menuOpen ? "scale-105 text-pink-600" : "scale-90 text-slate-400 opacity-80"
            )}
          >
            <span
              className={cn(
                "flex items-center justify-center rounded-2xl transition-all duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
                menuOpen
                  ? "size-10 -translate-y-2.5 bg-gradient-to-br from-pink-400 via-rose-400 to-amber-300 text-white shadow-[0_6px_16px_rgba(244,114,182,0.38)]"
                  : "size-7 translate-y-0 bg-transparent text-slate-400"
              )}
            >
              <LayoutGrid className="size-[19px] shrink-0" aria-hidden />
            </span>
            <span className={cn("text-[10px] leading-tight", menuOpen ? "font-bold" : "font-medium")}>
              Tiện ích
            </span>
          </button>
        </nav>
      </div>
    </>
  );
}
