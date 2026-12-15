"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Key, ShieldAlert, X } from "lucide-react";

export function FirstLoginBanner({ isTeacher }: { isTeacher: boolean }) {
  const router = useRouter();
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem("a6_first_login_dismissed") === "1";
    } catch {
      return false;
    }
  });
  const [openModal, setOpenModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState(isTeacher ? "admin123" : "123456");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (dismissed) return null;

  const handleChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.trim().length < 6) {
      setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể đổi mật khẩu.");
        return;
      }
      setOpenModal(false);
      setDismissed(true);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("a6_first_login_dismissed", "1");
    } catch {
      // ignore
    }
  };

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-200/90 bg-amber-50/90 px-3 py-2 text-xs text-amber-950">
        <div className="flex min-w-0 items-center gap-2">
          <ShieldAlert className="size-4 shrink-0 text-amber-600" />
          <span className="truncate font-medium">
            Đang dùng mật khẩu mặc định — hãy đổi mật khẩu riêng
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={() => setOpenModal(true)}
            className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-600"
          >
            Đổi MK
          </button>
          <button
            onClick={dismiss}
            className="rounded-lg p-1 text-amber-700 hover:bg-amber-200/50"
            title="Để sau"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </div>

      {openModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setOpenModal(false)}
          >
            <form
              onSubmit={handleChange}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-6 shadow-2xl"
            >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold text-[#173B82]">
                <Key className="size-4 text-rose-500" />
                <span>Đổi mật khẩu lần đầu</span>
              </h3>
              <button type="button" onClick={() => setOpenModal(false)} className="rounded-lg p-1 text-slate-400">
                <X className="size-4" />
              </button>
            </div>
            {error && <p className="rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">{error}</p>}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Mật khẩu hiện tại</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Mật khẩu mới (&ge; 6 ký tự)</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Nhập mật khẩu mới..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] py-2.5 text-sm font-extrabold text-white"
            >
              {saving ? "Đang lưu..." : "Lưu mật khẩu mới"}
            </button>
          </form>
        </div>,
          document.body
        )}
    </>
  );
}
