"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Settings, RotateCcw, Plus, ShieldCheck } from "lucide-react";

type AdminStudent = {
  membershipId: string;
  userId: string;
  fullName: string;
  teamName: string;
  position: string;
  hasLoggedIn: boolean;
};

type AdminCriterion = {
  id: string;
  label: string;
  kind: "POSITIVE" | "NEGATIVE";
  points: number;
  isActive: boolean;
};

const POSITIONS = [
  { value: "STUDENT", label: "Thành viên" },
  { value: "TEAM_LEADER", label: "Tổ trưởng" },
  { value: "TEAM_VICE_LEADER", label: "Tổ phó" },
  { value: "CLASS_VICE_MONITOR", label: "Lớp phó" },
  { value: "CLASS_MONITOR", label: "Lớp trưởng" },
];

export function AdminClient({
  currentWeekName,
  students,
  criteria,
}: {
  currentWeekName: string;
  students: AdminStudent[];
  criteria: AdminCriterion[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [weekName, setWeekName] = useState(currentWeekName);
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<"POSITIVE" | "NEGATIVE">("POSITIVE");
  const [points, setPoints] = useState("2");

  async function postAdmin(payload: Record<string, unknown>) {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (res.ok) {
      setMsg(json.message || "Đã cập nhật.");
      router.refresh();
    } else {
      setMsg(json.error || "Có lỗi xảy ra.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-[24px] border border-pink-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-[#173B82]">
              <Settings className="size-5 text-rose-500" />
              Quản trị GVCN (Lớp 12A6)
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Cấp lại mật khẩu học sinh, phân quyền cán sự và quản lý tiêu chí thi đua.
            </p>
          </div>
          <button
            type="button"
            onClick={() => postAdmin({ action: "RESET_ALL_STUDENTS" })}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-700 hover:bg-rose-100"
          >
            <RotateCcw className="size-3.5" />
            Reset MK tất cả HS
          </button>
        </div>

        {msg && (
          <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
            {msg}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!weekName.trim()) return;
            postAdmin({ action: "SET_WEEK", weekName: weekName.trim() });
          }}
          className="mt-3 flex flex-wrap items-center gap-2 border-t border-pink-100 pt-3"
        >
          <span className="text-xs font-bold text-slate-600">Tuần học hiện tại:</span>
          <input
            type="text"
            value={weekName}
            onChange={(e) => setWeekName(e.target.value)}
            placeholder="VD: Tuần 13"
            className="w-36 rounded-xl border border-pink-200 px-3 py-1.5 text-xs font-bold outline-hidden focus:border-rose-400"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] px-3 py-1.5 text-xs font-extrabold text-white"
          >
            Lưu tuần
          </button>
        </form>
      </div>

      {/* Add Criterion */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim()) return;
          postAdmin({ action: "ADD_CRITERION", label, kind, points: Number(points) });
          setLabel("");
        }}
        className="rounded-3xl border border-pink-200 bg-white p-4 shadow-xs"
      >
        <h2 className="text-sm font-extrabold text-[#173B82]">Tiêu chí cộng / trừ điểm</h2>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Tên tiêu chí mới..."
            className="min-w-[180px] flex-1 rounded-xl border border-pink-200 px-3 py-2 text-xs outline-hidden focus:border-rose-400"
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as "POSITIVE" | "NEGATIVE")}
            className="rounded-xl border border-pink-200 px-2.5 py-2 text-xs font-bold"
          >
            <option value="POSITIVE">+ Cộng</option>
            <option value="NEGATIVE">− Trừ</option>
          </select>
          <input
            type="number"
            min={1}
            max={50}
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            className="w-16 rounded-xl border border-pink-200 px-2.5 py-2 text-xs font-bold"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] px-3.5 py-2 text-xs font-extrabold text-white"
          >
            <Plus className="size-3.5" /> Thêm
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {criteria.map((c) => (
            <button
              type="button"
              key={c.id}
              onClick={() => postAdmin({ action: "TOGGLE_CRITERION", id: c.id, isActive: !c.isActive })}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                c.isActive
                  ? c.kind === "POSITIVE"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-slate-200 bg-slate-100 text-slate-400 line-through"
              }`}
            >
              {c.label} ({c.kind === "POSITIVE" ? `+${c.points}` : `-${c.points}`}đ)
            </button>
          ))}
        </div>
      </form>

      {/* Student Role & Password Management */}
      <div className="rounded-3xl border border-pink-200 bg-white p-4 shadow-xs">
        <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#173B82]">
          <ShieldCheck className="size-4 text-rose-500" />
          Phân quyền cán sự & Reset mật khẩu ({students.length} HS)
        </h2>

        <div className="mt-3 space-y-2">
          {students.map((s) => (
            <div
              key={s.userId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pink-100 bg-pink-50/30 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-extrabold text-slate-800">{s.fullName}</p>
                <p className="text-[11px] text-slate-500">
                  {s.teamName} • {s.hasLoggedIn ? "Đã kích hoạt" : "Lần đầu"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={s.position}
                  onChange={(e) =>
                    postAdmin({
                      action: "UPDATE_POSITION",
                      membershipId: s.membershipId,
                      position: e.target.value,
                    })
                  }
                  className="rounded-xl border border-pink-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700"
                >
                  {POSITIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => postAdmin({ action: "RESET_PASSWORD", targetUserId: s.userId })}
                  className="rounded-xl border border-pink-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-pink-50"
                >
                  Reset MK
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
