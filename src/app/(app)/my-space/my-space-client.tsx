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

  return (
    <div className="space-y-4">
      {/* Profile Hero */}
      <div className="rounded-[26px] bg-gradient-to-br from-[#EC4899] via-[#F43F5E] to-[#FB7185] p-5 text-white shadow-lg shadow-rose-200/60">
        <div className="flex items-center gap-3.5">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
            <UserCircle2 className="size-8 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-pink-100">
              Không gian cá nhân
            </p>
            <h1 className="truncate text-xl font-black">{fullName}</h1>
            <p className="text-xs font-semibold text-pink-100">
              {teamName} • {role === "STUDENT" ? "Học sinh 12A6" : "Giáo viên chủ nhiệm"}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-xs">
            <p className="text-[11px] font-semibold text-pink-100">Điểm tích lũy</p>
            <p className="mt-0.5 text-2xl font-black">{totalPoints}đ</p>
          </div>
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-xs">
            <p className="text-[11px] font-semibold text-pink-100">Thứ hạng lớp</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-2xl font-black">
              <Trophy className="size-5 text-amber-200" />
              {rank ? `#${rank}` : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Change password */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-3xl border border-pink-200 bg-white p-4 shadow-xs"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#173B82]">
          <Key className="size-4 text-rose-500" />
          Đổi mật khẩu tài khoản
        </h2>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Mật khẩu hiện tại"
            className="min-w-0 rounded-2xl border border-pink-200 bg-[#FFFDF9] px-3.5 py-2.5 text-xs outline-hidden focus:border-rose-400"
          />
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
            className="min-w-0 rounded-2xl border border-pink-200 bg-[#FFFDF9] px-3.5 py-2.5 text-xs outline-hidden focus:border-rose-400"
          />
          <button
            type="submit"
            disabled={saving}
            className="shrink-0 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:brightness-105 disabled:opacity-50"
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
      <div className="rounded-3xl border border-pink-200 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#173B82]">
          <Clock className="size-4 text-rose-500" />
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
