"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, UserCheck, X, ArrowRight } from "lucide-react";

export function FirstLoginBanner({ isTeacher }: { isTeacher: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem("a6_first_login_dismissed") === "1";
    } catch {
      return false;
    }
  });

  if (dismissed || pathname === "/my-space") return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("a6_first_login_dismissed", "1");
    } catch {
      // ignore
    }
  };

  return (
    <div className="mb-4 overflow-hidden rounded-3xl border border-pink-200/80 bg-gradient-to-r from-pink-50 via-white to-sky-50 p-4 shadow-xs">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 via-rose-400 to-sky-400 text-white shadow-xs">
            <UserCheck className="size-5" />
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 sm:text-sm">
              <Sparkles className="size-3.5 text-pink-500" />
              Chào mừng {isTeacher ? "Cô" : "bạn"} mới vào A6Class!
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600 sm:text-xs">
              Hãy thiết lập nhanh tài khoản (đổi mật khẩu riêng, chọn Avatar &amp; Biệt danh 12A6) để bắt đầu.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/my-space?setup=1"
            onClick={() => router.push("/my-space?setup=1")}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
          >
            <span>Thiết lập tài khoản</span>
            <ArrowRight className="size-3.5" />
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-full bg-white p-2 text-slate-400 ring-1 ring-pink-100 hover:text-slate-600"
            title="Để sau"
            aria-label="Để sau"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
