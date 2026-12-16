"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  UserCircle2,
  Trophy,
  Key,
  CheckCircle2,
  Clock,
  Camera,
  Sparkles,
  AtSign,
  Quote,
  Award,
} from "lucide-react";

type LogItem = {
  id: string;
  amount: number;
  reason: string;
  note: string | null;
  approvalStatus: string;
  giverName: string;
  createdAt: string;
};

const PRESET_AVATARS = [
  { id: "/avatars/lotus.jpg", label: "Sen hồng" },
  { id: "/avatars/sky.jpg", label: "Bầu trời" },
  { id: "/avatars/sun.jpg", label: "Nắng mai" },
  { id: "/avatars/cat.jpg", label: "Mèo con" },
  { id: "/avatars/star.jpg", label: "Ngôi sao" },
  { id: "/avatars/flower.jpg", label: "Hoa đào" },
] as const;

const LEGACY_PRESET_MAP: Record<string, string> = {
  "preset:lotus": "/avatars/lotus.jpg",
  "preset:sky": "/avatars/sky.jpg",
  "preset:sun": "/avatars/sun.jpg",
  "preset:cat": "/avatars/cat.jpg",
  "preset:star": "/avatars/star.jpg",
  "preset:flower": "/avatars/flower.jpg",
};

async function cropAvatarFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });
    const size = Math.min(img.width, img.height);
    const sx = (img.width - size) / 2;
    const sy = (img.height - size) / 2;
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 400;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas error");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, size, size, 0, 0, 400, 400);
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function AvatarBadge({
  avatarUrl,
  fullName,
  sizeClass = "size-16",
}: {
  avatarUrl: string | null;
  fullName: string;
  sizeClass?: string;
}) {
  const resolved = avatarUrl ? (LEGACY_PRESET_MAP[avatarUrl] ?? avatarUrl) : null;
  const initial = fullName.trim().split(" ").pop()?.charAt(0) ?? "A";

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={fullName}
        className={`${sizeClass} shrink-0 rounded-2xl object-cover ring-2 ring-white/60 shadow-sm`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-white/30 to-white/10 text-xl font-black text-white ring-2 ring-white/50 shadow-sm`}
    >
      {initial}
    </div>
  );
}

export function MySpaceClient({
  fullName,
  email,
  role,
  teamName,
  initialAvatarUrl,
  initialNickname,
  initialBio,
  totalPoints,
  rank,
  momentsCount,
  logs,
}: {
  fullName: string;
  email: string;
  role: string;
  teamName: string;
  initialAvatarUrl: string | null;
  initialNickname: string;
  initialBio: string;
  totalPoints: number;
  rank: number | null;
  momentsCount: number;
  logs: LogItem[];
}) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [nickname, setNickname] = useState(initialNickname);
  const [bio, setBio] = useState(initialBio);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [isErr, setIsErr] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await cropAvatarFile(file);
      setAvatarUrl(dataUrl);
    } catch {
      setProfileErr(true);
      setProfileMsg("Không thể đọc ảnh đã chọn.");
    }
    e.target.value = "";
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg("");
    setProfileErr(false);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          avatarUrl,
          nickname: nickname.trim(),
          bio: bio.trim(),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setProfileErr(false);
        setProfileMsg("Đã lưu hồ sơ cá nhân!");
        router.refresh();
      } else {
        setProfileErr(true);
        setProfileMsg(json.error || "Không thể lưu hồ sơ.");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword.trim()) {
      setIsErr(true);
      setMsg("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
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
      {/* Profile Hero */}
      <div className="lotus-banner rounded-3xl p-5 text-white shadow-[0_12px_28px_-10px_rgba(244,114,182,0.45)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AvatarBadge avatarUrl={avatarUrl} fullName={fullName} sizeClass="size-16" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-extrabold sm:text-2xl">{fullName}</h1>
                {nickname.trim() && (
                  <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[11px] font-bold">
                    @{nickname.trim()}
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-white/90">
                {teamName} · {role === "ADMIN" ? "Quản trị viên" : role === "TEACHER" ? "Giáo viên chủ nhiệm" : "Học sinh 12A6"}
              </p>
              {bio.trim() && (
                <p className="mt-1 text-xs italic text-white/95">&ldquo;{bio.trim()}&rdquo;</p>
              )}
            </div>
          </div>

          <Link
            href="/praise"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-pink-600 shadow-xs transition hover:brightness-98"
          >
            <Sparkles className="size-3.5" />
            <span>Vào Vườn Hoa ({momentsCount})</span>
          </Link>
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

      {/* Profile Customization: Avatar, Nickname & Bio */}
      <form onSubmit={handleSaveProfile} className="soft-card space-y-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <UserCircle2 className="size-4 text-pink-500" />
            Tùy chỉnh Hồ sơ &amp; Avatar
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-bold text-pink-600">
            <Award className="size-3" />
            12A6 Profile
          </span>
        </div>

        {/* Avatar Picker */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-600">Chọn Avatar mẫu hoặc tải ảnh riêng</p>
          <div className="flex flex-wrap items-center gap-2.5">
            {PRESET_AVATARS.map((p) => {
              const selected = avatarUrl === p.id || LEGACY_PRESET_MAP[avatarUrl ?? ""] === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setAvatarUrl(p.id)}
                  className={`flex flex-col items-center gap-1 rounded-2xl p-1.5 transition ${
                    selected ? "bg-pink-50 ring-2 ring-pink-400" : "hover:bg-pink-50/50"
                  }`}
                >
                  <img
                    src={p.id}
                    alt={p.label}
                    className="size-12 rounded-xl object-cover shadow-2xs"
                  />
                  <span className="text-[10px] font-bold text-slate-600">{p.label}</span>
                </button>
              );
            })}

            <label className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-dashed border-pink-200 bg-pink-50/40 px-3 py-1.5 text-pink-600 transition hover:bg-pink-50">
              <span className="flex size-11 items-center justify-center rounded-xl bg-white shadow-2xs">
                <Camera className="size-5" />
              </span>
              <span className="text-[10px] font-bold">Tải ảnh</span>
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Nickname & Bio */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-600">
              <AtSign className="size-3.5 text-pink-500" />
              Biệt danh hiển thị
            </span>
            <input
              type="text"
              maxLength={40}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Ví dụ: Bông sen 12A6"
              className="w-full rounded-xl border border-pink-100 bg-white px-3.5 py-2.5 text-xs outline-hidden focus:border-pink-300"
            />
          </label>
          <label className="space-y-1">
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Quote className="size-3.5 text-sky-500" />
              Giới thiệu / Slogan cá nhân
            </span>
            <input
              type="text"
              maxLength={160}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Câu nói yêu thích hoặc mục tiêu năm học..."
              className="w-full rounded-xl border border-pink-100 bg-white px-3.5 py-2.5 text-xs outline-hidden focus:border-pink-300"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {profileMsg ? (
            <p
              className={`flex items-center gap-1 text-xs font-bold ${
                profileErr ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              <CheckCircle2 className="size-3.5" />
              {profileMsg}
            </p>
          ) : (
            <span className="text-[11px] text-slate-400">
              Thông tin sẽ hiển thị đồng bộ trên thanh tài khoản
            </span>
          )}
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-xl bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105 disabled:opacity-50"
          >
            {savingProfile ? "Đang lưu..." : "Lưu hồ sơ"}
          </button>
        </div>
      </form>

      {/* Change password */}
      <form onSubmit={handleChangePassword} noValidate className="soft-card p-5">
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
