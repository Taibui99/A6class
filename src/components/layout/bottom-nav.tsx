"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Trophy, Gamepad2, LayoutDashboard, LayoutGrid, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { HOME_PATH } from "@/lib/home";

export function BottomNav() {
  const pathname = usePathname();

  const items = [
    { href: "/dashboard", label: "Trang chủ", icon: LayoutDashboard },
    { href: "/praise", label: "Tuyên dương", icon: Sparkles },
    { href: "/weekly-ranking", label: "Xếp hạng", icon: Trophy },
    { href: "/game-duties", label: "Trò chơi", icon: Gamepad2 },
    { href: HOME_PATH, label: "Thêm", icon: LayoutGrid },
  ];

  return (
    <div className="fixed inset-x-3 bottom-2.5 z-40 rounded-full border border-rose-200/80 bg-white/90 px-2 shadow-[0_8px_28px_rgba(236,72,153,0.18)] backdrop-blur-xl md:hidden">
      <nav className="grid h-14 grid-cols-5 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");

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
              <Icon className={cn("size-4 shrink-0", isActive ? "stroke-[2.5]" : "stroke-[1.9]")} aria-hidden />
              <span className="max-w-[62px] truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
