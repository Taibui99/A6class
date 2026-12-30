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
import { HonorPopup } from "@/components/layout/honor-popup";
import { InstallAppGate } from "@/components/layout/install-app-gate";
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

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [pendingCount, recentHonorPosts] = await Promise.all([
    isTeacher
      ? prisma.pointTransaction.count({
          where: { approvalStatus: "PENDING" },
        })
      : Promise.resolve(0),
    prisma.post.findMany({
      where: {
        content: { startsWith: "[VINH DANH]" },
        createdAt: { gte: since24h },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, content: true },
    }),
  ]);
  const honorCount = recentHonorPosts.length;
  const latestHonor = recentHonorPosts[0] ?? null;
  const vnNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }));
  const vnDow = vnNow.getDay();
  const isSummaryDay = vnDow === 6 || vnDow === 0;

  return (
    <div className="tammi-canvas relative min-h-dvh text-slate-900 antialiased md:grid md:grid-cols-[264px_minmax(0,1fr)]">
      <InstallAppGate />
      <WelcomeOverlay />
      <HonorPopup
        count={honorCount}
        latestId={latestHonor?.id ?? null}
        latestMessage={latestHonor?.content ?? null}
      />

      {/* Desktop Floating Frosted-Glass Rail (Tammi Web style) */}
      <aside className="sticky top-3 z-30 my-3 ml-3 hidden h-[calc(100dvh-24px)] flex-col gap-5 overflow-y-auto rounded-3xl px-3.5 py-4 md:flex tammi-glass">
        <Link href="/dashboard" className="group flex items-center gap-3 px-1.5">
          <img
            src="/logo-a6.jpg?v=3"
            alt="Logo A6Class"
            className="size-10 shrink-0 rounded-2xl object-cover shadow-xs ring-1 ring-slate-200/80 transition-transform group-hover:scale-105"
          />
          <div className="min-w-0">
            <span className="block text-[17px] font-extrabold tracking-tight text-slate-900">
              A6<span className="text-rose-500">Class</span>
            </span>
            <span className="block truncate text-[11px] font-medium text-slate-500">
              Lớp 12A6 · THPT Lộc Ninh
            </span>
          </div>
        </Link>

        <SidebarNav isTeacher={isTeacher} pendingCount={pendingCount} />

        <div className="mt-auto overflow-hidden rounded-2xl border border-slate-200/70 bg-white/80">
          <UserMenu user={user} variant="desktop" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Desktop Top Header Bar (md+) — crisp, ZERO heavy backdrop blur */}
        <header className="sticky top-0 z-20 hidden h-16 items-center justify-between gap-4 border-b border-pink-100/80 bg-white/95 px-6 md:flex lg:px-8">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-900">Lớp 12A6</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500">THPT Lộc Ninh</span>
            <span className="ml-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              {weekLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/students"
              className="glass-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <Search className="size-3.5 text-pink-500" />
              <span>Tìm học sinh...</span>
            </Link>
            {isTeacher && (
              <Link
                href="/approvals"
                className="glass-btn-sky inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
              >
                <ClipboardCheck className="size-3.5" />
                <span>Duyệt điểm</span>
                {pendingCount > 0 && (
                  <span className="rounded-full bg-white/95 px-1.5 py-0.5 text-[11px] font-extrabold text-sky-700 tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </Link>
            )}
            <Link
              href="/students"
              className="glass-btn-pink inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
            >
              <PlusCircle className="size-3.5" />
              <span>Chấm điểm</span>
            </Link>
          </div>
        </header>

        {/* Mobile Frosted-Glass Header */}
        <header className="lotus-header sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200/60 px-4 md:hidden">
          <Link href="/dashboard" className="flex min-h-[40px] items-center gap-2.5 active:opacity-75">
            <img
              src="/logo-a6.jpg?v=3"
              alt="Logo A6Class"
              className="size-8 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-slate-200/80"
            />
            <div className="leading-tight">
              <span className="block text-[15px] font-extrabold tracking-tight text-slate-900">
                A6<span className="text-rose-500">Class</span>
              </span>
              <span className="block text-[11px] font-medium text-slate-500">Lớp 12A6 · THPT Lộc Ninh</span>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <UserMenu user={user} variant="mobile" isTeacher={isTeacher} pendingCount={pendingCount} />
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-10">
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

        {/* Tammi-style Floating Frosted-Glass Bottom Nav */}
        <BottomNav />
      </div>
    </div>
  );
}
