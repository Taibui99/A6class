"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Key,
  LogIn,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
} from "lucide-react";

type RosterItem = {
  id: string;
  fullName: string;
  teamName: string;
  roleLabel: string;
  isTeacher: boolean;
  hasLoggedIn?: boolean;
};

const PRESET_AVATARS = [
  { id: "preset:lotus", label: "Sen hồng", bg: "from-pink-400 via-rose-400 to-amber-300" },
  { id: "preset:sky", label: "Bầu trời", bg: "from-sky-400 via-cyan-400 to-indigo-400" },
  { id: "preset:sun", label: "Nắng mai", bg: "from-amber-400 via-orange-400 to-pink-400" },
  { id: "preset:cat", label: "Mèo con", bg: "from-violet-400 via-fuchsia-400 to-pink-400" },
  { id: "preset:star", label: "Ngôi sao", bg: "from-emerald-400 via-teal-400 to-sky-400" },
  { id: "preset:flower", label: "Hoa đào", bg: "from-rose-400 via-pink-300 to-amber-200" },
] as const;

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

export default function LoginPage() {
  const router = useRouter();
  const [className, setClassName] = useState("12A6");
  const [roster, setRoster] = useState<RosterItem[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // 3-step Setup Wizard for first-time accounts (!hasLoggedIn)
  const [setupStep, setSetupStep] = useState<0 | 1 | 2 | 3>(0);
  const [avatarUrl, setAvatarUrl] = useState<string>("preset:lotus");
  const [nickname, setNickname] = useState("");
  const [bio, setBio] = useState("");

  useEffect(() => {
    fetch("/api/auth/roster")
      .then((r) => r.json())
      .then((d) => {
        if (d.className) setClassName(d.className);
        if (Array.isArray(d.roster)) setRoster(d.roster);
      })
      .finally(() => setLoadingRoster(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.teamName.toLowerCase().includes(q) ||
        r.roleLabel.toLowerCase().includes(q)
    );
  }, [roster, search]);

  const selectedPerson = roster.find((r) => r.id === selectedId);
  const isNewAccount = Boolean(selectedPerson && !selectedPerson.hasLoggedIn);

  const handleExistingLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !password) {
      setError("Vui lòng chọn tên của bạn và nhập mật khẩu.");
      return;
    }
    try {
      setSubmitting(true);
      setError("");
      const res = await fetch("/api/auth/pick-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedId, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Đăng nhập thất bại.");
        return;
      }
      try {
        sessionStorage.removeItem("a6_app_welcomed");
      } catch {
        // ignore
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep1Password = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim().length < 6) {
      setError("Mật khẩu mới cần tối thiểu 6 ký tự.");
      return;
    }
    if (password !== confirmPwd) {
      setError("Mật khẩu xác nhận chưa khớp.");
      return;
    }
    try {
      setSubmitting(true);
      setError("");
      const res = await fetch("/api/auth/pick-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedId, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể kích hoạt tài khoản.");
        return;
      }
      setSetupStep(2);
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep2Profile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          avatarUrl,
          nickname: nickname.trim(),
          bio: bio.trim(),
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error || "Không thể lưu hồ sơ.");
        return;
      }
      setSetupStep(3);
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishEnterApp = () => {
    try {
      sessionStorage.removeItem("a6_app_welcomed");
    } catch {
      // ignore
    }
    router.push("/dashboard");
    router.refresh();
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#FFF8FB] p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-[0_12px_36px_rgba(236,72,153,0.12)]">
        <div className="bg-gradient-to-r from-pink-500 via-rose-500 to-sky-400 p-6 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold">
            <Sparkles className="size-3.5" />
            <span>Lớp {className} · Ngôi nhà số 12A6</span>
          </div>
          <h1 className="mt-2 text-2xl font-black">
            {setupStep > 0 ? "Thiết lập tài khoản mới" : `Đăng nhập Lớp ${className}`}
          </h1>
          <p className="mt-1 text-xs text-pink-50">
            {setupStep > 0
              ? `Bước ${setupStep}/3 · ${selectedPerson?.fullName ?? ""}`
              : "Chọn tên của bạn trong danh sách lớp để đăng nhập hoặc đăng ký lần đầu."}
          </p>
        </div>

        {/* 3-Step Setup Wizard */}
        {setupStep > 0 && selectedPerson ? (
          <div className="space-y-4 p-6">
            {/* Step Progress */}
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-all ${
                    s <= setupStep ? "bg-gradient-to-r from-pink-400 to-rose-400" : "bg-pink-100"
                  }`}
                />
              ))}
            </div>

            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {setupStep === 1 && (
              <form onSubmit={handleStep1Password} className="space-y-3.5">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Bước 1: Đặt mật khẩu riêng</h2>
                  <p className="text-[11px] text-slate-500">
                    Tạo mật khẩu bảo mật (tối thiểu 6 ký tự) cho tài khoản {selectedPerson.fullName}.
                  </p>
                </div>
                <div className="relative">
                  <Key className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu mới (>= 6 ký tự)"
                    required
                    minLength={6}
                    className="w-full rounded-xl border border-pink-100 bg-white py-2.5 pl-10 pr-11 text-sm outline-hidden focus:border-pink-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400"
                  >
                    {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <input
                  type={showPwd ? "text" : "password"}
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  placeholder="Nhập lại mật khẩu để xác nhận"
                  required
                  className="w-full rounded-xl border border-pink-100 bg-white px-3.5 py-2.5 text-sm outline-hidden focus:border-pink-400"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSetupStep(0);
                      setError("");
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600"
                  >
                    <ArrowLeft className="size-3.5" />
                    Quay lại
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
                  >
                    <span>{submitting ? "Đang kích hoạt..." : "Tiếp tục (Bước 2)"}</span>
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </form>
            )}

            {setupStep === 2 && (
              <form onSubmit={handleStep2Profile} className="space-y-3.5">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Bước 2: Setup Profile 12A6</h2>
                  <p className="text-[11px] text-slate-500">
                    Chọn Avatar, đặt Biệt danh và Slogan cá nhân của bạn.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {PRESET_AVATARS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setAvatarUrl(p.id)}
                      className={`rounded-xl p-1 transition ${
                        avatarUrl === p.id ? "bg-pink-50 ring-2 ring-pink-400" : ""
                      }`}
                    >
                      <span
                        className={`flex size-10 items-center justify-center rounded-lg bg-gradient-to-br ${p.bg} text-xs font-black text-white`}
                      >
                        {selectedPerson.fullName.trim().split(" ").pop()?.charAt(0) ?? "A"}
                      </span>
                    </button>
                  ))}
                  <label className="flex cursor-pointer items-center gap-1 rounded-xl border border-dashed border-pink-200 bg-pink-50/50 px-3 py-2 text-[11px] font-bold text-pink-600">
                    <Camera className="size-4" />
                    <span>Tải ảnh</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const data = await cropAvatarFile(f);
                        setAvatarUrl(data);
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  maxLength={40}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Biệt danh của bạn (không bắt buộc)"
                  className="w-full rounded-xl border border-pink-100 bg-white px-3.5 py-2.5 text-xs outline-hidden focus:border-pink-400"
                />
                <input
                  type="text"
                  maxLength={160}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Giới thiệu ngắn / Slogan (không bắt buộc)"
                  className="w-full rounded-xl border border-pink-100 bg-white px-3.5 py-2.5 text-xs outline-hidden focus:border-pink-400"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 py-3 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
                >
                  <span>{submitting ? "Đang lưu..." : "Lưu & Tiếp tục (Bước 3)"}</span>
                  <ArrowRight className="size-3.5" />
                </button>
              </form>
            )}

            {setupStep === 3 && (
              <div className="space-y-4 py-2 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 ring-1 ring-emerald-200">
                  <CheckCircle2 className="size-8" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Hoàn tất thiết lập tài khoản!
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Chào mừng {nickname.trim() || selectedPerson.fullName} gia nhập ngôi nhà 12A6.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFinishEnterApp}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:brightness-105"
                >
                  <Sparkles className="size-4" />
                  <span>Bước 3: Vào App 12A6 ngay</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleExistingLogin} className="space-y-4 p-6">
            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {/* Tìm & Chọn tên */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                1. Chọn tên của bạn ({filtered.length} thành viên)
              </label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tên học sinh, giáo viên hoặc tổ..."
                  className="w-full rounded-xl border border-pink-100 bg-white py-2.5 pl-10 pr-4 text-sm outline-hidden focus:border-pink-400"
                />
              </div>

              <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-pink-100 bg-pink-50/30 p-2">
                {loadingRoster ? (
                  <div className="py-6 text-center text-xs text-slate-400">Đang tải danh sách lớp...</div>
                ) : filtered.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">Không tìm thấy tên phù hợp.</div>
                ) : (
                  filtered.map((item) => {
                    const active = selectedId === item.id;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => {
                          setSelectedId(item.id);
                          setPassword("");
                          setConfirmPwd("");
                          setError("");
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                          active
                            ? "bg-pink-500 font-bold text-white shadow-xs"
                            : "bg-white text-slate-700 hover:bg-pink-50/60"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <UserCheck className={`size-4 shrink-0 ${active ? "text-white" : "text-pink-400"}`} />
                          <span className="truncate font-semibold">{item.fullName}</span>
                        </span>
                        <span
                          className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            active
                              ? "bg-white/25 text-white"
                              : item.isTeacher
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.isTeacher ? item.roleLabel : `${item.teamName} • ${item.roleLabel}`}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* New account -> Register 3-step button; Existing account -> Password + Login */}
            {isNewAccount ? (
              <div className="space-y-2.5 rounded-2xl border border-pink-100 bg-pink-50/40 p-3.5">
                <p className="text-xs font-bold text-pink-700">
                  Tài khoản mới chưa kích hoạt lần đầu
                </p>
                <p className="text-[11px] text-slate-600">
                  Bấm đăng ký để thiết lập mật khẩu riêng và hồ sơ cá nhân trong 3 bước nhanh.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setPassword("");
                    setConfirmPwd("");
                    setSetupStep(1);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 py-3 text-sm font-extrabold text-white shadow-md transition hover:brightness-105"
                >
                  <UserPlus className="size-4" />
                  <span>Đăng ký tài khoản mới</span>
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-800">
                    2. Mật khẩu {selectedPerson ? `cho ${selectedPerson.fullName}` : ""}
                  </label>
                  <div className="relative">
                    <Key className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPwd ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu của bạn"
                      className="w-full rounded-xl border border-pink-100 bg-white py-2.5 pl-10 pr-11 text-sm font-medium outline-hidden focus:border-pink-400"
                    />
                    <button
                      type="button"
                      aria-label={showPwd ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                    >
                      {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !selectedId}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:brightness-105 disabled:opacity-50"
                >
                  <LogIn className="size-4" />
                  <span>{submitting ? "Đang đăng nhập..." : "Vào Lớp Học Ngay"}</span>
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
