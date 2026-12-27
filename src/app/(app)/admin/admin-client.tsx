"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Plus, ShieldCheck, UserPlus, Trash2, Search, Gamepad2 } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import { GameDutiesClient } from "@/app/(app)/game-duties/game-duties-client";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormSelect } from "@/components/ui/form-select";

type AdminStudent = {
  membershipId: string;
  userId: string;
  fullName: string;
  teamId: string;
  teamName: string;
  position: string;
  hasLoggedIn: boolean;
};

type AdminTeam = { id: string; name: string };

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

type LegacyDuty = {
  id: string;
  weekNumber: number;
  weekLabel: string;
  assignedNames: string;
  gameName: string;
  materials: string;
  description: string;
  status: string;
};

export function AdminClient({
  currentWeekName,
  teams,
  students,
  criteria,
  legacyDuties,
}: {
  currentWeekName: string;
  teams: AdminTeam[];
  students: AdminStudent[];
  criteria: AdminCriterion[];
  legacyDuties: LegacyDuty[];
}) {
  const router = useRouter();
  const [adminTab, setAdminTab] = useState<"CLASS" | "LEGACY_GAMES">("CLASS");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [weekName, setWeekName] = useState(currentWeekName);
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<"POSITIVE" | "NEGATIVE">("POSITIVE");
  const [points, setPoints] = useState("2");
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentTeamId, setNewStudentTeamId] = useState(teams[0]?.id ?? "");
  const [studentQuery, setStudentQuery] = useState("");
  const [showHiddenCriteria, setShowHiddenCriteria] = useState(false);

  const activeCriteria = criteria.filter((c) => c.isActive);
  const hiddenCriteria = criteria.filter((c) => !c.isActive);

  const filteredStudents = students.filter((s) => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return true;
    return s.fullName.toLowerCase().includes(q) || s.teamName.toLowerCase().includes(q);
  });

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
      <PageHero
        badge="🌸 QUẢN TRỊ GVCN"
        title="Quản trị Lớp 12A6"
        subtitle="Cấp lại mật khẩu, chuyển tổ, thêm học sinh, phân quyền cán sự và quản lý tiêu chí."
        right={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => postAdmin({ action: "RESET_ALL_STUDENTS" })}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-white px-3 py-2 text-xs font-extrabold text-rose-700 shadow-2xs hover:bg-rose-50"
            >
              <RotateCcw className="size-3.5" />
              Reset MK tất cả HS
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <Trash2 className="size-3.5" />
              Reset điểm về 0đ
            </button>
          </div>
        }
      />

      {/* Admin Tab Switcher */}
      <div className="inline-flex rounded-2xl bg-pink-50/90 p-1 ring-1 ring-pink-100">
        <button
          type="button"
          onClick={() => setAdminTab("CLASS")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            adminTab === "CLASS"
              ? "bg-white text-pink-600 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <ShieldCheck className="size-3.5" />
          Quản trị lớp
        </button>
        <button
          type="button"
          onClick={() => setAdminTab("LEGACY_GAMES")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            adminTab === "LEGACY_GAMES"
              ? "bg-white text-pink-600 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Gamepad2 className="size-3.5" />
          Minigame cũ ({legacyDuties.length})
        </button>
      </div>

      {adminTab === "LEGACY_GAMES" ? (
        <GameDutiesClient
          initialDuties={legacyDuties}
          teamNames={teams.map((t) => t.name)}
          isTeacher={true}
        />
      ) : (
      <>
      <div className="rounded-3xl border border-rose-100 bg-white p-4 shadow-xs">
        {msg && (
          <p className="mb-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
            {msg}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!weekName.trim()) return;
            postAdmin({ action: "SET_WEEK", weekName: weekName.trim() });
          }}
          className="flex items-center gap-2"
        >
          <span className="shrink-0 text-xs font-bold text-slate-600">Tuần hiện tại:</span>
          <input
            type="text"
            value={weekName}
            onChange={(e) => setWeekName(e.target.value)}
            placeholder="VD: Tuần 13"
            className="min-w-0 flex-1 rounded-xl border border-pink-200 px-3 py-1.5 text-xs font-bold outline-hidden focus:border-rose-400 sm:max-w-[160px]"
          />
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] px-3.5 py-1.5 text-xs font-extrabold text-white"
          >
            Lưu tuần
          </button>
        </form>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Add Student */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newStudentName.trim()) return;
            postAdmin({
              action: "ADD_STUDENT",
              fullName: newStudentName.trim(),
              teamId: newStudentTeamId,
            });
            setNewStudentName("");
          }}
          className="rounded-3xl border border-rose-100 bg-white p-4 shadow-xs"
        >
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <UserPlus className="size-4 text-rose-500" />
            Thêm học sinh mới vào lớp
          </h2>
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              placeholder="Họ và tên học sinh..."
              className="min-w-0 flex-1 rounded-xl border border-pink-200 px-3 py-2 text-xs outline-hidden focus:border-rose-400"
            />
            <div className="flex gap-2">
              <FormSelect
                value={newStudentTeamId}
                onChange={setNewStudentTeamId}
                options={teams.map((t) => ({ value: t.id, label: t.name }))}
                ariaLabel="Chọn tổ cho học sinh mới"
                className="flex-1 rounded-xl border border-pink-200 bg-white px-3 py-2 text-xs font-bold sm:flex-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] px-4 py-2 text-xs font-extrabold text-white"
              >
                <Plus className="size-3.5" /> Thêm HS
              </button>
            </div>
          </div>
        </form>

        {/* Add Criterion */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!label.trim()) return;
            postAdmin({
              action: "ADD_CRITERION",
              label,
              kind,
              points: kind === "NEGATIVE" ? 1 : Number(points),
            });
            setLabel("");
          }}
          className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900">Tiêu chí Điểm tốt &amp; Vi phạm</h2>
            <button
              type="button"
              onClick={() => postAdmin({ action: "SYNC_OFFICIAL_CRITERIA" })}
              className="min-h-[34px] rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600 transition-colors hover:bg-rose-100"
            >
              Đồng bộ bảng chuẩn 12A6
            </button>
          </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Tên tiêu chí mới..."
            className="min-w-[180px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-hidden focus:border-rose-400"
          />
          <FormSelect
            value={kind}
            onChange={(v) => setKind(v as "POSITIVE" | "NEGATIVE")}
            options={[
              { value: "POSITIVE", label: "+ Điểm tốt" },
              { value: "NEGATIVE", label: "! Vi phạm (đếm lần)" },
            ]}
            ariaLabel="Loại tiêu chí"
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold"
          />
          {kind === "POSITIVE" && (
            <input
              type="number"
              min={1}
              max={50}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className="w-16 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold"
            />
          )}
          <button
            type="submit"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white transition-colors hover:bg-rose-600"
          >
            <Plus className="size-3.5" /> Thêm
          </button>
        </div>

        <p className="mt-2 text-[11px] text-slate-400">
          Bấm vào từng thẻ để ẩn tiêu chí. Vi phạm chỉ đếm số lần, không trừ điểm.
        </p>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {activeCriteria.map((c) => (
            <button
              type="button"
              key={c.id}
              onClick={() => postAdmin({ action: "TOGGLE_CRITERION", id: c.id, isActive: false })}
              className={`min-h-[32px] rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                c.kind === "POSITIVE"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {c.kind === "POSITIVE" ? `${c.label} (+${c.points}đ)` : `${c.label} (đếm lần)`}
            </button>
          ))}
        </div>

        {hiddenCriteria.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => setShowHiddenCriteria((v) => !v)}
              className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-200"
            >
              {showHiddenCriteria
                ? `Ẩn ${hiddenCriteria.length} tiêu chí cũ`
                : `Xem ${hiddenCriteria.length} tiêu chí đã ẩn`}
            </button>
            {showHiddenCriteria && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {hiddenCriteria.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => postAdmin({ action: "TOGGLE_CRITERION", id: c.id, isActive: true })}
                    className="min-h-[30px] rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-400 line-through hover:text-slate-600"
                  >
                    {c.kind === "POSITIVE" ? `${c.label} (+${c.points}đ)` : `${c.label} (đếm lần)`}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </form>
      </div>

      {/* Student Role, Team & Password Management */}
      <div className="rounded-2xl border border-slate-200/75 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
        <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <ShieldCheck className="size-4 text-rose-500" />
            Phân tổ, Chức vụ &amp; Reset mật khẩu ({filteredStudents.length}/{students.length} HS)
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Tìm học sinh hoặc tổ..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs outline-hidden focus:border-rose-400 focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
          {filteredStudents.map((s) => (
            <div
              key={s.userId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/50 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-800">{s.fullName}</p>
                <p className="text-[11px] text-slate-500">
                  {s.teamName} • {s.hasLoggedIn ? "Đã kích hoạt" : "Lần đầu"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <FormSelect
                  value={s.teamId}
                  onChange={(val) =>
                    postAdmin({
                      action: "MOVE_TEAM",
                      membershipId: s.membershipId,
                      teamId: val,
                    })
                  }
                  options={teams.map((t) => ({ value: t.id, label: t.name }))}
                  ariaLabel={`Chuyển tổ cho ${s.fullName}`}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                />
                <FormSelect
                  value={s.position}
                  onChange={(val) =>
                    postAdmin({
                      action: "UPDATE_POSITION",
                      membershipId: s.membershipId,
                      position: val,
                    })
                  }
                  options={POSITIONS}
                  ariaLabel={`Chức vụ của ${s.fullName}`}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => postAdmin({ action: "RESET_PASSWORD", targetUserId: s.userId })}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Reset MK
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      </>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Reset toàn bộ điểm về 0đ"
        message="Bạn chắc chắn muốn xóa toàn bộ điểm thi đua để đưa lớp về 0đ? Thao tác này không thể hoàn tác."
        confirmLabel="Xác nhận reset"
        danger
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          void postAdmin({ action: "CLEAR_ALL_POINTS" });
        }}
      />
    </div>
  );
}
