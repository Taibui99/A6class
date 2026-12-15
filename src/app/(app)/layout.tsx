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
    <div className="min-h-dvh bg-[#FBF9FA] text-zinc-900 antialiased md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      {/* Desktop Sidebar — Clean Silk White with Soft Rose Accent */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r border-zinc-200/70 bg-white px-4 py-5 md:flex">
        <Link href="/dashboard" className="flex items-center gap-3 px-2 group">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-lg ring-1 ring-rose-200/70 transition-transform group-hover:scale-105">
            🌸
          </span>
          <div className="min-w-0">
            <span className="block text-[17px] font-extrabold tracking-tight text-zinc-900">
              A6<span className="text-rose-500">Class</span>
            </span>
            <span className="block text-[11px] font-medium text-zinc-400">Lớp 12A6 · Hạnh phúc</span>
          </div>
        </Link>

        <SidebarNav isTeacher={isTeacher} />

        <div className="mt-auto overflow-hidden rounded-2xl border border-zinc-200/70 bg-[#FBF9FA]">
          <UserMenu user={user} variant="desktop" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Mobile App Header — Floating Native Feel */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-zinc-200/60 bg-[#FBF9FA]/85 px-4 backdrop-blur-xl md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5 active:opacity-70">
            <span className="flex size-8 items-center justify-center rounded-xl bg-rose-50 text-sm ring-1 ring-rose-200/70">
              🌸
            </span>
            <div className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight text-zinc-900">
                A6<span className="text-rose-500">Class</span>
              </span>
              <span className="block text-[10px] font-medium text-zinc-400">Lớp 12A6</span>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <UserMenu user={user} variant="mobile" />
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-10">
          <div className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6 sm:py-7 lg:px-8">
            {user.mustChangePassword && <FirstLoginBanner isTeacher={isTeacher} />}
            <AnimatedPage>{children}</AnimatedPage>
          </div>
        </main>

        {/* Mobile Floating Dock */}
        <BottomNav />
      </div>
    </div>
  );
}
