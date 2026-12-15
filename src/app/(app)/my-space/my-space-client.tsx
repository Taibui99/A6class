"use client";

import { useState } from "react";
import { UserCircle2, Trophy, Key, CheckCircle2, Clock } from "lucide-react";

type LogItem = {
  id: string;
  amount: number;
  reason: string;
  note: string | null;
  approvalStatus: string;
  giverName: string;
  createdAt: string;
};

export function MySpaceClient({
  fullName,
  role,
  teamName,
  totalPoints,
  rank,
  logs,
}: {
  fullName: string;
  role: string;
  teamName: string;
  totalPoints: number;
  rank: number | null;
  logs: LogItem[];
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [isErr, setIsErr] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.trim().length < 6) {
      setIsErr(true);
      setMsg("Mật khẩu mới cần ít nhất 6 ký tự.");
      return;
    }
    setSaving(true);
    setMsg("");
    setIsErr(false);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (res.ok) {
        setIsErr(false);
        setMsg("Đã đổi mật khẩu thành công!");
        setCurrentPassword("");
        setNewPassword("");
      } else {
        setIsErr(true);
        setMsg(json.error || "Không thể đổi mật khẩu.");
      }
    } finally {
      setSaving(false);
    }
  }

  const approvedPraises = logs.filter((l) => l.approvalStatus === "APPROVED" && l.amount > 0).length;
  const approvedReminders = logs.filter((l) => l.approvalStatus === "APPROVED" && l.amount < 0).length;

  return (
    <div className="anim-tab space-y-4">
      {/* Profile Hero — Lotus Pink + Sky Blue + Butter Yellow */}
      <div className="lotus-banner rounded-3xl p-5 text-white shadow-[0_12px_28px_-10px_rgba(244,114,182,0.45)] sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/25 backdrop-blur-xs">
            <UserCircle2 className="size-8 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
              Không gian cá nhân
            </p>
            <h1 className="truncate text-xl font-extrabold sm:text-2xl">{fullName}</h1>
            <p className="text-xs font-medium text-white/90">
              {teamName} · {role === "STUDENT" ? "Học sinh 12A6" : "Giáo viên chủ nhiệm"}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/20 p-3 backdrop-blur-xs">
            <p className="text-[11px] font-medium text-white/85">Điểm tích lũy</p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums">
              {totalPoints > 0 ? `+${totalPoints}` : totalPoints}đ
            </p>
          </div>
          <div className="rounded-2xl bg-white/20 p-3 backdrop-blur-xs">
            <p className="text-[11px] font-medium text-white/85">Thứ hạng lớp</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-2xl font-extrabold tabular-nums">
              <Trophy className="size-5 text-amber-200" />
              {rank ? `#${rank}` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/20 p-3 backdrop-blur-xs">
            <p className="text-[11px] font-medium text-white/85">Lượt khen (+)</p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{approvedPraises}</p>
          </div>
          <div className="rounded-2xl bg-white/20 p-3 backdrop-blur-xs">
            <p className="text-[11px] font-medium text-white/85">Lượt nhắc (−)</p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums">{approvedReminders}</p>
          </div>
        </div>
      </div>

      {/* Change password */}
      <form
        onSubmit={handleChangePassword}
        className="soft-card p-5"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Key className="size-4 text-pink-500" />
          Đổi mật khẩu tài khoản
        </h2>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Mật khẩu hiện tại"
            className="min-w-0 rounded-xl border border-pink-100 bg-white px-3.5 py-2.5 text-xs outline-hidden focus:border-pink-300"
          />
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
            className="min-w-0 rounded-xl border border-pink-100 bg-white px-3.5 py-2.5 text-xs outline-hidden focus:border-pink-300"
          />
          <button
            type="submit"
            disabled={saving}
            className="shrink-0 rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105 disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : "Cập nhật mật khẩu"}
          </button>
        </div>
        {msg && (
          <p
            className={`mt-2 flex items-center gap-1 text-xs font-bold ${
              isErr ? "text-rose-600" : "text-emerald-600"
            }`}
          >
            <CheckCircle2 className="size-3.5" />
            {msg}
          </p>
        )}
      </form>

      {/* Personal history */}
      <div className="soft-card p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Clock className="size-4 text-pink-500" />
          Lịch sử điểm của bạn
        </h2>

        <div className="mt-3 space-y-2">
          {logs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Bạn chưa có lượt cộng/trừ điểm nào.
            </p>
          ) : (
            logs.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-pink-100 bg-pink-50/40 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-800">{l.reason}</p>
                  <p className="text-[11px] text-slate-500">
                    Ghi nhận: {l.giverName}
                    {l.approvalStatus === "PENDING" && " • Chờ duyệt"}
                    {l.approvalStatus === "REJECTED" && " • Đã từ chối"}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-xl px-2.5 py-1 font-black ${
                    l.amount >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {l.amount > 0 ? `+${l.amount}` : l.amount}đ
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
