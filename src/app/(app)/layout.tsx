import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { getOnboardingState } from "@/lib/onboarding/service";
import { UserMenu } from "@/components/layout/user-menu";
import { AnimatedPage } from "@/components/layout/animated-page";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { BottomNav } from "@/components/layout/bottom-nav";
import { FirstLoginBanner } from "@/components/layout/first-login-banner";
import Link from "next/link";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isTeacher = isStaff(user.role);

  return (
    <div className="min-h-dvh bg-[#FAFAFC] text-slate-900 antialiased md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      {/* Sidebar tối giản kiểu Linear / Apple */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto border-r border-slate-200/60 bg-white/80 p-3.5 backdrop-blur-xl md:flex">
        <div className="flex items-center gap-2.5 px-1 pt-1">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-400 text-base text-white shadow-sm">
            🌸
          </span>
          <Link href="/dashboard" className="text-lg font-black tracking-tight text-slate-900">
            A6<span className="text-rose-500">CLASS</span>
          </Link>
        </div>

        <SidebarNav isTeacher={isTeacher} />

        <div className="mt-auto overflow-hidden rounded-2xl border border-pink-100 bg-pink-50/50 shadow-xs">
          <UserMenu user={user} variant="desktop" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Top bar tối giản kiểu iOS */}
        <header className="sticky top-0 z-40 flex h-12 items-center justify-between gap-3 border-b border-slate-200/60 bg-[#FAFAFC]/85 px-4 backdrop-blur-xl md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2 active:opacity-70">
            <span className="flex size-6 items-center justify-center rounded-lg bg-gradient-to-tr from-rose-500 to-pink-500 text-[11px] text-white">
              🌸
            </span>
            <span className="text-[15px] font-bold tracking-tight text-slate-900">
              12A6
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <UserMenu user={user} variant="mobile" />
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-8">
          <div className="mx-auto w-full max-w-6xl px-3.5 py-3.5 sm:px-6 sm:py-5 lg:px-8">
            {user.mustChangePassword && <FirstLoginBanner isTeacher={isTeacher} />}
            <AnimatedPage>{children}</AnimatedPage>
          </div>
        </main>

        {/* Bottom navigation bar dạng viên thuốc kính nổi cho điện thoại */}
        <BottomNav />
      </div>
    </div>
  );
}
