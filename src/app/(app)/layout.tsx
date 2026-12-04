import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { getOnboardingState } from "@/lib/onboarding/service";
import { Brand } from "@/components/layout/brand";
import { UserMenu } from "@/components/layout/user-menu";
import { AnimatedPage } from "@/components/layout/animated-page";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { BottomNav } from "@/components/layout/bottom-nav";
import { FirstLoginBanner } from "@/components/layout/first-login-banner";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isTeacher = isStaff(user.role);

  // Học sinh mới (đặc biệt là đăng nhập Google lần đầu) phải ghi rõ họ tên
  // và tổ trước khi vào app. Giáo viên và admin bỏ qua.
  if (!isTeacher) {
    const { needed } = await getOnboardingState(user.id);
    if (needed) redirect("/onboarding");
  }

  return (
    <div className="min-h-dvh bg-[#FFF7FA] md:grid md:grid-cols-[248px_minmax(0,1fr)]" style={{ backgroundImage: "radial-gradient(rgba(236, 72, 153, 0.08) 1.5px, transparent 1.5px)", backgroundSize: "24px 24px" }}>
      {/* Sidebar trắng-hồng hoa đào cho desktop */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto border-r border-pink-100 bg-white/95 p-4 backdrop-blur-md md:flex">
        <div className="flex items-center gap-2.5 px-1 pt-1">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-400 text-base text-white shadow-sm">
            🌸
          </span>
          <Brand size="sm" />
        </div>

        <SidebarNav isTeacher={isTeacher} />

        <div className="mt-auto overflow-hidden rounded-2xl border border-pink-100 bg-pink-50/50 shadow-xs">
          <UserMenu user={user} variant="desktop" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Top bar gọn cho điện thoại */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-pink-100 bg-white/90 px-4 backdrop-blur-xl md:hidden">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-tr from-rose-500 to-pink-500 text-sm text-white">
              🌸
            </span>
            <Brand size="sm" />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <UserMenu user={user} variant="mobile" />
          </div>
        </header>

        {/* Main content: padding đáy = chiều cao floating pill + safe-area */}
        <main className="flex-1 pb-[calc(82px+env(safe-area-inset-bottom))] md:pb-8">
          <div className="mx-auto w-full max-w-6xl px-3 py-5 sm:px-6 lg:px-8">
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
