"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Key, LogIn, Search, Sparkles, UserCheck } from "lucide-react";

type RosterItem = {
  id: string;
  fullName: string;
  teamName: string;
  roleLabel: string;
  isTeacher: boolean;
  hasLoggedIn?: boolean;
};

export default function LoginPage() {
  const router = useRouter();
  const [className, setClassName] = useState("12A6");
  const [roster, setRoster] = useState<RosterItem[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

  const handleSubmit = async (e: React.FormEvent) => {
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
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="flex min-h-dvh items-center justify-center bg-[#FFF7FA] p-4"
      style={{
        backgroundImage: "radial-gradient(rgba(236, 72, 153, 0.1) 1.5px, transparent 1.5px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-[28px] border border-pink-200 bg-white shadow-[0_16px_44px_rgba(236,72,153,0.14)]">
        <div className="bg-gradient-to-r from-[#EC4899] via-[#F43F5E] to-[#FB7185] p-6 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold">
            <Sparkles className="size-3.5" />
            <span>Lớp {className} • Hệ thống quản lý lớp học</span>
          </div>
          <h1 className="mt-2 text-2xl font-black">🌸 Đăng Nhập Lớp {className}</h1>
          <p className="mt-1 text-xs text-pink-50">
            Chọn đúng tên của bạn trong danh sách lớp để vào nhanh, không cần tạo tài khoản mới.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* Tìm & Chọn tên */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold text-[#173B82]">
              1. Chọn tên của bạn ({roster.length} thành viên)
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Gõ tên hoặc tổ (ví dụ: Thảo, Tổ 1, GVCN)..."
                className="w-full rounded-2xl border border-pink-200 bg-[#FFFDF9] py-2.5 pl-10 pr-4 text-sm outline-hidden focus:border-rose-400"
              />
            </div>

            <div className="max-h-52 space-y-1 overflow-y-auto rounded-2xl border border-pink-100 bg-pink-50/30 p-2">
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
                        setError("");
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                        active
                          ? "bg-gradient-to-r from-[#EC4899] to-[#F43F5E] font-extrabold text-white shadow-xs"
                          : "bg-white text-slate-700 hover:bg-pink-50"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <UserCheck className={`size-4 shrink-0 ${active ? "text-white" : "text-rose-400"}`} />
                        <span className="truncate font-bold">{item.fullName}</span>
                        {!item.isTeacher && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                              active
                                ? "bg-white/20 text-white"
                                : item.hasLoggedIn
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {item.hasLoggedIn ? "Đã kích hoạt" : "Lần đầu"}
                          </span>
                        )}
                      </span>
                      <span
                        className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-white/25 text-white"
                            : item.isTeacher
                              ? "bg-amber-100 text-amber-800"
                              : "bg-pink-100 text-rose-700"
                        }`}
                      >
                        {item.isTeacher ? "GVCN" : `${item.teamName} • ${item.roleLabel}`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Mật khẩu */}
          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-[#173B82]">
              2. Mật khẩu {selectedPerson ? `cho ${selectedPerson.fullName}` : ""}
            </label>
            <div className="relative">
              <Key className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu của bạn"
                className="w-full rounded-2xl border border-pink-200 bg-[#FFFDF9] py-3 pl-10 pr-11 text-sm font-medium outline-hidden focus:border-rose-400"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
              >
                {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {selectedPerson && !selectedPerson.isTeacher && !selectedPerson.hasLoggedIn && (
              <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
                ✨ Lần đầu vào lớp: nhập mật khẩu bạn muốn tự đặt (tối thiểu 4 ký tự) để kích hoạt ngay!
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedId}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:brightness-105 disabled:opacity-50"
          >
            <LogIn className="size-4" />
            <span>{submitting ? "Đang đăng nhập..." : "Vào Lớp Học Ngay"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
