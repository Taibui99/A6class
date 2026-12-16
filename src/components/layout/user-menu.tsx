"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LogOut,
  Loader2,
  GraduationCap,
  X,
  PlusCircle,
  ChevronRight,
} from "lucide-react";

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { isStaff } from "@/lib/auth/roles";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { cn, getInitials } from "@/lib/utils";
import type { CurrentUser } from "@/lib/auth/current";
import { isActivePath, navItems } from "./nav-items";
import {
  ApproveArtIcon,
  FlowerArtIcon,
  StatsArtIcon,
  GameArtIcon,
  AdminArtIcon,
  ProfileArtIcon,
} from "@/components/ui/lotus-icons";

export function UserMenu({
  user,
  variant = "desktop",
  isTeacher: isTeacherProp,
  pendingCount = 0,
}: {
  user: CurrentUser;
  variant?: "desktop" | "mobile";
  isTeacher?: boolean;
  pendingCount?: number;
}) {
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openDrawer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDrawerClosing(false);
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    if (!drawerOpen || drawerClosing) return;
    setDrawerClosing(true);
    closeTimerRef.current = setTimeout(() => {
      setDrawerOpen(false);
      setDrawerClosing(false);
      closeTimerRef.current = null;
    }, 210);
  }, [drawerOpen, drawerClosing]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  function handleSignOut() {
    startTransition(async () => {
      try {
        await signOut();
      } catch {
        setError(true);
      }
    });
  }

  const isTeacher = isTeacherProp ?? isStaff(user.role);
  const LEGACY_MAP: Record<string, string> = {
    "preset:lotus": "/avatars/lotus.jpg",
    "preset:sky": "/avatars/sky.jpg",
    "preset:sun": "/avatars/sun.jpg",
    "preset:cat": "/avatars/cat.jpg",
    "preset:star": "/avatars/star.jpg",
    "preset:flower": "/avatars/flower.jpg",
  };
  const resolvedAvatar = user.avatarUrl ? (LEGACY_MAP[user.avatarUrl] ?? user.avatarUrl) : null;
  const utilityHrefs = ["/praise", "/game-duties", "/approvals", "/stats", "/admin"];
  const utilityItems = navItems.filter(
    (item) => utilityHrefs.includes(item.href) && (!item.teacherOnly || isTeacher)
  );

  if (variant === "mobile") {
    return (
      <>
        <button
          type="button"
          onClick={openDrawer}
          aria-label="Mở tiện ích & tài khoản"
          title="Tiện ích & Tài khoản"
          className="flex items-center gap-1.5 rounded-full bg-white/80 p-0.5 pr-2 ring-1 ring-pink-200/80 transition duration-200 hover:bg-pink-50 active:scale-92"
        >
          <Avatar data-size="sm">
            {resolvedAvatar ? (
              <AvatarImage src={resolvedAvatar} alt={user.fullName} />
            ) : null}
            <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
          </Avatar>
          <span className="text-[11px] font-bold text-pink-600">Tiện ích</span>
          {isTeacher && pendingCount > 0 && (
            <span className="lotus-badge-pulse rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
              {pendingCount}
            </span>
          )}
        </button>

        {/* Side Utility Drawer (portal to body so it covers BottomNav & uses solid white) */}
        {drawerOpen &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              className={cn(
                "fixed inset-0 z-[120] flex justify-end bg-slate-950/50 md:hidden",
                drawerClosing ? "anim-backdrop-out" : "anim-backdrop"
              )}
              onClick={closeDrawer}
            >
              <aside
                role="dialog"
                aria-modal="true"
                aria-label="Tiện ích & Tài khoản 12A6"
                className={cn(
                  "flex h-full w-[82vw] max-w-xs flex-col justify-between overflow-y-auto border-l border-pink-100 bg-white p-4 pb-[max(24px,env(safe-area-inset-bottom))] shadow-2xl",
                  drawerClosing ? "anim-drawer-out" : "anim-drawer-in"
                )}
                onClick={(e) => e.stopPropagation()}
              >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-pink-500">
                    Tiện ích 12A6
                  </span>
                  <button
                    type="button"
                    aria-label="Đóng"
                    onClick={closeDrawer}
                    className="rounded-full bg-white p-1.5 text-slate-500 ring-1 ring-pink-100 transition hover:text-pink-600 active:scale-90"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* User Profile Card */}
                <Link
                  href="/my-space"
                  onClick={closeDrawer}
                  style={{ animationDelay: "40ms" }}
                  className="anim-stagger flex items-center gap-3 rounded-2xl bg-white p-3 shadow-xs ring-1 ring-pink-100 transition active:scale-[0.97]"
                >
                  <Avatar>
                    {resolvedAvatar ? (
                      <AvatarImage src={resolvedAvatar} alt={user.fullName} />
                    ) : null}
                    <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-slate-900">{user.fullName}</p>
                    <p className="text-[11px] font-medium text-pink-600">
                      Xem &amp; chỉnh sửa hồ sơ
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-slate-400" />
                </Link>

                {/* Utility List */}
                <div className="space-y-1.5">
                  <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Tính năng mở rộng
                  </p>
                  {utilityItems.map((item, idx) => {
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
                        onClick={closeDrawer}
                        style={{ animationDelay: `${70 + idx * 35}ms` }}
                        className={cn(
                          "anim-stagger flex items-center gap-3 rounded-2xl px-3 py-2.5 text-xs font-bold transition active:scale-[0.97]",
                          active
                            ? "bg-pink-50 text-pink-700 ring-1 ring-pink-200"
                            : "bg-white text-slate-700 ring-1 ring-pink-100 hover:bg-pink-50/50"
                        )}
                      >
                        <ArtIcon className="size-6 shrink-0" />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.href === "/approvals" && isTeacher && pendingCount > 0 && (
                          <span className="rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                            {pendingCount}
                          </span>
                        )}
                        <ChevronRight className="size-3.5 text-slate-300" />
                      </Link>
                    );
                  })}

                  <Link
                    href="/my-space"
                    onClick={closeDrawer}
                    style={{ animationDelay: `${70 + utilityItems.length * 35}ms` }}
                    className="anim-stagger flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5 text-xs font-bold text-slate-700 ring-1 ring-pink-100 transition active:scale-[0.97]"
                  >
                    <ProfileArtIcon className="size-6 shrink-0" />
                    <span className="flex-1 truncate">Tùy chỉnh Avatar &amp; Biệt danh</span>
                    <ChevronRight className="size-3.5 text-slate-300" />
                  </Link>
                </div>

                <Link
                  href="/students"
                  onClick={closeDrawer}
                  style={{ animationDelay: "220ms" }}
                  className="anim-stagger flex w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 py-3 text-xs font-bold text-white shadow-sm transition active:scale-[0.97]"
                >
                  <PlusCircle className="size-4" />
                  <span>Mở Sổ điểm &amp; Chấm ngay</span>
                </Link>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={pending}
                className="mt-4 flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-3 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
              >
                {pending ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <LogOut aria-hidden="true" className="size-4" />
                )}
                <span>Đăng xuất</span>
              </button>
            </aside>
          </div>,
          document.body
        )}
      </>
    );
  }

  return (
    <div className="p-2.5">
      <div className="flex items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-white">
        <Link
          href="/my-space"
          title="Quản lý tài khoản"
          className="flex min-w-0 flex-1 items-center gap-2.5"
        >
          <Avatar>
            {resolvedAvatar ? (
              <AvatarImage src={resolvedAvatar} alt={user.fullName} />
            ) : null}
            <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-slate-900">{user.fullName}</p>
            <p className="flex items-center gap-1 truncate text-[11px] font-medium text-slate-500">
              <GraduationCap aria-hidden="true" className="size-3 shrink-0" />
              <span className="truncate">
                {user.role === "ADMIN"
                  ? "Quản trị viên"
                  : isTeacher
                    ? "Giáo viên"
                    : "Học sinh"}
                {user.className ? ` · ${user.className}` : ""}
              </span>
            </p>
          </div>
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleSignOut}
          disabled={pending}
          aria-label="Đăng xuất"
          title="Đăng xuất"
        >
          {pending ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <LogOut aria-hidden="true" className="size-4" />
          )}
        </Button>
      </div>
      {error && (
        <p className="px-2 pb-1 text-xs text-danger">
          Không thể đăng xuất. Vui lòng thử lại.
        </p>
      )}
    </div>
  );
}
