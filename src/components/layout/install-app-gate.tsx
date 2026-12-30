"use client";

import { useEffect, useState } from "react";
import { Download, Share, PlusSquare, ExternalLink, Copy, Check, Smartphone } from "lucide-react";

type GateMode = "NONE" | "ANDROID" | "IOS" | "IN_APP";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Hard Mobile PWA Install Gate.
 * - Desktop PC: never blocked.
 * - Installed standalone PWA (iOS/Android): never blocked.
 * - Mobile web browser: full-screen gate with 1-tap Android install,
 *   2-step Safari Share guide on iOS, or "Open in Safari/Chrome" for Zalo/FB webviews.
 */
export function InstallAppGate() {
  const [mode, setMode] = useState<GateMode>("NONE");
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    // Never block installed PWAs
    if (isStandalone) {
      setMode("NONE");
      return;
    }

    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    // Never block desktop PC users
    if (!isMobile) {
      setMode("NONE");
      return;
    }

    const isInAppBrowser =
      /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|BytedanceWebview|TikTok/i.test(ua);
    const isIOS =
      /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    if (isInAppBrowser) {
      setMode("IN_APP");
    } else if (isIOS) {
      setMode("IOS");
    } else {
      setMode("ANDROID");
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setMode("NONE");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallAndroid = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setMode("NONE");
      }
      setDeferredPrompt(null);
    } catch {
      // keep gate open with manual instructions
    } finally {
      setInstalling(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (mode === "NONE") return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt ứng dụng A6Class"
      className="fixed inset-0 z-[220] flex h-[100dvh] w-full flex-col items-center justify-center overflow-y-auto bg-[linear-gradient(155deg,#FDF2F8_0%,#FFFDF9_52%,#F0F9FF_100%)] px-5 pt-[max(24px,env(safe-area-inset-top))] pb-[max(28px,env(safe-area-inset-bottom))] text-slate-900"
    >
      <div className="w-full max-w-sm rounded-[28px] border border-pink-200/80 bg-white/95 p-6 text-center shadow-[0_18px_48px_rgba(236,72,153,0.16)]">
        <img
          src="/logo-a6.jpg?v=3"
          alt="Logo A6Class"
          className="mx-auto size-16 rounded-2xl object-cover shadow-md ring-2 ring-pink-200"
        />

        <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-pink-50 px-3 py-1 text-[11px] font-bold text-pink-600">
          <Smartphone className="size-3.5" />
          Trải nghiệm App Lớp 12A6
        </span>

        <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-slate-900">
          Cài A6Class về máy để dùng
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          Bản web trên điện thoại cần thêm vào màn hình chính để chạy mượt toàn màn hình và chụp Khoảnh khắc 12A6 như app thật.
        </p>

        {/* IN-APP BROWSER (Zalo / Facebook / Messenger / TikTok) */}
        {mode === "IN_APP" && (
          <div className="mt-5 space-y-3 text-left">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950">
              <p className="flex items-center gap-1.5 font-bold">
                <ExternalLink className="size-4 shrink-0 text-amber-600" />
                Bạn đang mở trong Zalo / Facebook
              </p>
              <p className="mt-1">
                Bấm nút <strong>•••</strong> ở góc trên bên phải → chọn{" "}
                <strong>Mở bằng Safari / Chrome</strong> rồi cài app về máy.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="glass-btn-pink inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold"
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              <span>{copied ? "Đã sao chép link!" : "Sao chép link để mở bằng trình duyệt"}</span>
            </button>
          </div>
        )}

        {/* ANDROID (Chrome / Edge / Samsung) */}
        {mode === "ANDROID" && (
          <div className="mt-5 space-y-3">
            {deferredPrompt ? (
              <button
                type="button"
                onClick={handleInstallAndroid}
                disabled={installing}
                className="glass-btn-pink inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold disabled:opacity-60"
              >
                <Download className="size-4" />
                <span>{installing ? "Đang cài đặt..." : "Cài A6Class ngay (1 chạm)"}</span>
              </button>
            ) : (
              <div className="rounded-2xl border border-pink-100 bg-pink-50/60 p-4 text-left text-xs leading-relaxed text-slate-700">
                <p className="font-bold text-slate-900">Làm nhanh 2 bước trên Chrome / Edge:</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                  <li>
                    Bấm biểu tượng menu <strong>⋮</strong> ở góc trên bên phải.
                  </li>
                  <li>
                    Chọn <strong>Cài đặt ứng dụng</strong> (hoặc{" "}
                    <strong>Thêm vào màn hình chính</strong>).
                  </li>
                </ol>
              </div>
            )}
            <p className="text-[11px] font-medium text-slate-500">
              Cài xong hãy mở <strong>A6Class</strong> từ màn hình chính.
            </p>
          </div>
        )}

        {/* iOS (Safari) */}
        {mode === "IOS" && (
          <div className="mt-5 space-y-3 text-left">
            <div className="space-y-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/60 p-4 text-xs leading-relaxed text-slate-800">
              <div className="flex items-start gap-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sky-500 text-[11px] font-extrabold text-white">
                  1
                </span>
                <p>
                  Bấm nút <strong>Chia sẻ</strong>{" "}
                  <Share className="mx-0.5 inline size-4 text-sky-600" /> ở thanh dưới cùng Safari.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-pink-500 text-[11px] font-extrabold text-white">
                  2
                </span>
                <p>
                  Kéo chọn <strong>Thêm vào MH chính</strong>{" "}
                  <PlusSquare className="mx-0.5 inline size-4 text-pink-600" /> → bấm{" "}
                  <strong>Thêm</strong>.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-extrabold text-white">
                  3
                </span>
                <p>
                  Mở biểu tượng <strong>A6Class</strong> ngay ngoài màn hình chính!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bouncing pointer arrow aimed at Safari Share button on iOS */}
      {mode === "IOS" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] flex justify-center"
        >
          <div className="anim-gentle-float rounded-full bg-sky-500 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-lg">
            ↓ Bấm nút Chia sẻ ở đây
          </div>
        </div>
      )}
    </div>
  );
}
