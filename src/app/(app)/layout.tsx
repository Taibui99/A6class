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
    <div className="lotus-canvas min-h-dvh text-slate-900 antialiased md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      {/* Desktop Sidebar — Richer Lotus Pink + Sky Tint */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r border-pink-200/75 bg-gradient-to-b from-pink-100/80 via-rose-50/75 to-sky-50/70 px-4 py-5 backdrop-blur-md md:flex">
        <Link href="/dashboard" className="group flex items-center gap-3 px-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 via-rose-400 to-amber-300 text-sm font-black text-white shadow-xs transition-transform group-hover:scale-105">
            A6
          </span>
          <div className="min-w-0">
            <span className="block text-[17px] font-extrabold tracking-tight text-slate-900">
              A6<span className="text-pink-500">Class</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-400">Lớp 12A6 · THPT Lộc Ninh</span>
          </div>
        </Link>

        <SidebarNav isTeacher={isTeacher} />

        <div className="mt-auto overflow-hidden rounded-2xl border border-pink-100/80 bg-gradient-to-br from-pink-50/50 via-white to-sky-50/50">
          <UserMenu user={user} variant="desktop" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Mobile App Header — Lotus Wash */}
        <header className="lotus-header sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-pink-100/70 px-4 backdrop-blur-xl md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5 active:opacity-70">
            <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 via-rose-400 to-amber-300 text-xs font-black text-white shadow-xs">
              A6
            </span>
            <div className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight text-slate-900">
                A6<span className="text-pink-500">Class</span>
              </span>
              <span className="block text-[10px] font-medium text-slate-500">Lớp 12A6 · THPT Lộc Ninh</span>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <UserMenu user={user} variant="mobile" />
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-10">
          <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
            {user.mustChangePassword && <FirstLoginBanner isTeacher={isTeacher} />}
            <AnimatedPage>{children}</AnimatedPage>
          </div>
        </main>

        {/* Cake-style Bottom Bar with Center Highlight Button */}
        <BottomNav />
      </div>
    </div>
  );
}
