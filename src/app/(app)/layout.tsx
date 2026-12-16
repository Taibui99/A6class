import { Search, PlusCircle, ClipboardCheck } from "lucide-react";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";
import { currentWeekLabel } from "@/lib/competition/scoring";
import { UserMenu } from "@/components/layout/user-menu";
import { AnimatedPage } from "@/components/layout/animated-page";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { BottomNav } from "@/components/layout/bottom-nav";
import { FirstLoginBanner } from "@/components/layout/first-login-banner";
import { NoticeAlertBanner } from "@/components/layout/notice-alert-banner";
import { WelcomeOverlay } from "@/components/layout/welcome-overlay";
import Link from "next/link";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isTeacher = isStaff(user.role);
  const weekLabel = currentWeekLabel();

  // Check pending approvals count & Vietnam weekend summary day (Sat/Sun)
  const cls = await prisma.class.findFirst({ select: { id: true } });
  const pendingCount = cls
    ? await prisma.pointTransaction.count({
        where: { classId: cls.id, approvalStatus: "PENDING" },
      })
    : 0;
  const vnNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }));
  const vnDow = vnNow.getDay();
  const isSummaryDay = vnDow === 6 || vnDow === 0;

  return (
    <div className="lotus-canvas relative min-h-dvh text-slate-900 antialiased md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      {/* Ambient Living Lotus-Pastel Backdrop (GPU-only, pointer-events-none) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="lotus-orb-a absolute -top-20 -left-16 size-72 rounded-full bg-pink-200/35 blur-3xl transform-gpu" />
        <div className="lotus-orb-b absolute top-1/3 -right-20 size-80 rounded-full bg-sky-200/35 blur-3xl transform-gpu" />
        <div className="lotus-orb-a absolute -bottom-24 left-1/3 size-72 rounded-full bg-amber-100/45 blur-3xl transform-gpu" />
        <svg
          viewBox="0 0 24 24"
          className="lotus-twinkle absolute top-20 right-[12%] size-4 text-pink-300/80"
          fill="currentColor"
        >
          <path d="M12 2c1.7 4 4.6 6.9 8.5 8.5-3.9 1.6-6.8 4.5-8.5 8.5-1.7-4-4.6-6.9-8.5-8.5 3.9-1.6 6.8-4.5 8.5-8.5z" />
        </svg>
        <svg
          viewBox="0 0 24 24"
          style={{ animationDelay: "1.4s" }}
          className="lotus-twinkle absolute bottom-28 left-[18%] size-3.5 text-sky-300/80"
          fill="currentColor"
        >
          <path d="M12 2c1.7 4 4.6 6.9 8.5 8.5-3.9 1.6-6.8 4.5-8.5 8.5-1.7-4-4.6-6.9-8.5-8.5 3.9-1.6 6.8-4.5 8.5-8.5z" />
        </svg>
      </div>
      <WelcomeOverlay />
      {/* Desktop Sidebar — Richer Lotus Pink + Sky Tint */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r border-pink-200/75 bg-gradient-to-b from-pink-100/90 via-rose-50/90 to-sky-50/90 px-4 py-5 md:flex">
        <Link href="/dashboard" className="group flex items-center gap-3 px-2">
          <img
            src="/logo-a6.jpg?v=3"
            alt="Logo A6Class"
            className="size-9 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-pink-200 transition-transform group-hover:scale-105"
          />
          <div className="min-w-0">
            <span className="block text-[17px] font-extrabold tracking-tight text-slate-900">
              A6<span className="text-pink-500">Class</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-400">Lớp 12A6 · THPT Lộc Ninh</span>
          </div>
        </Link>

        <SidebarNav isTeacher={isTeacher} pendingCount={pendingCount} />

        <div className="mt-auto overflow-hidden rounded-2xl border border-pink-100/80 bg-gradient-to-br from-pink-50/50 via-white to-sky-50/50">
          <UserMenu user={user} variant="desktop" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Desktop Top Header Bar (md+) */}
        <header className="sticky top-0 z-30 hidden h-14 items-center justify-between gap-4 border-b border-pink-100/80 bg-white/95 px-6 md:flex lg:px-8">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="font-bold text-slate-800">Lớp 12A6</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500">THPT Lộc Ninh</span>
            <span className="ml-1 rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              {weekLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/students"
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-100 bg-pink-50/50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-pink-50 hover:text-pink-600"
            >
              <Search className="size-3.5" />
              <span>Tìm học sinh...</span>
            </Link>
            {isTeacher && (
              <Link
                href="/approvals"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-100 bg-sky-50/60 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100/70"
              >
                <ClipboardCheck className="size-3.5" />
                <span>Duyệt điểm</span>
                {pendingCount > 0 && (
                  <span className="lotus-badge-pulse rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </Link>
            )}
            <Link
              href="/students"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:brightness-105"
            >
              <PlusCircle className="size-3.5" />
              <span>Chấm điểm</span>
            </Link>
          </div>
        </header>

        {/* Mobile App Header — Lotus Wash */}
        <header className="lotus-header sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-pink-100/70 px-4 md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5 active:opacity-70">
            <img
              src="/logo-a6.jpg?v=3"
              alt="Logo A6Class"
              className="size-8 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-pink-200"
            />
            <div className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight text-slate-900">
                A6<span className="text-pink-500">Class</span>
              </span>
              <span className="block text-[10px] font-medium text-slate-500">Lớp 12A6 · THPT Lộc Ninh</span>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <UserMenu user={user} variant="mobile" isTeacher={isTeacher} pendingCount={pendingCount} />
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-10">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
            {user.mustChangePassword && <FirstLoginBanner isTeacher={isTeacher} />}
            <NoticeAlertBanner
              isTeacher={isTeacher}
              pendingCount={pendingCount}
              isSummaryDay={isSummaryDay}
              weekLabel={weekLabel}
            />
            <AnimatedPage>{children}</AnimatedPage>
          </div>
        </main>

        {/* Cake-style Bottom Bar with Center Highlight Button */}
        <BottomNav />
      </div>
    </div>
  );
}
