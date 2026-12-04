"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Search, PlusCircle, X, CheckCircle2, Users, Sparkles } from "lucide-react";

type StudentItem = {
  id: string;
  fullName: string;
  teamId: string;
  teamName: string;
  position: string;
  points: number;
  logs: Array<{ id: string; amount: number; reason: string; note: string | null; createdAt: string }>;
};

type TeamItem = { id: string; name: string };
type CriterionItem = { id: string; label: string; kind: "POSITIVE" | "NEGATIVE"; points: number };

const POSITION_LABEL: Record<string, string> = {
  CLASS_MONITOR: "Lớp trưởng",
  CLASS_VICE_MONITOR: "Lớp phó",
  ACADEMIC_VICE_MONITOR: "Lớp phó học tập",
  ACTIVITY_VICE_MONITOR: "Lớp phó phong trào",
  LABOR_VICE_MONITOR: "Lớp phó lao động",
  TEAM_LEADER: "Tổ trưởng",
  TEAM_VICE_LEADER: "Tổ phó",
  STUDENT: "Thành viên",
};

export function StudentsClient({
  students,
  teams,
  criteria,
  canRecord,
  isTeacher,
  myUserId,
  myTeamId,
  myRole,
}: {
  students: StudentItem[];
  teams: TeamItem[];
  criteria: CriterionItem[];
  canRecord: boolean;
  isTeacher: boolean;
  myUserId: string;
  myTeamId: string;
  myRole: string;
}) {
  const router = useRouter();
  const isTeamLeader = myRole === "TEAM_LEADER" || myRole === "TEAM_VICE_LEADER";
  const [selectedTeam, setSelectedTeam] = useState(
    isTeamLeader && myTeamId ? myTeamId : "ALL"
  );
  const [query, setQuery] = useState("");
  const [detailStudent, setDetailStudent] = useState<StudentItem | null>(null);
  const [recordTarget, setRecordTarget] = useState<StudentItem | null>(null);

  // Record modal state
  const [kind, setKind] = useState<"POSITIVE" | "NEGATIVE">("POSITIVE");
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("2");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedTeam !== "ALL" && s.teamId !== selectedTeam) return false;
      if (q && !s.fullName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [students, selectedTeam, query]);

  const filteredCriteria = criteria.filter((c) => c.kind === kind);

  const canRecordTarget = (s: StudentItem) => {
    if (!canRecord) return false;
    if (isTeacher) return true;
    if (s.id === myUserId) return false;
    if (isTeamLeader) return s.teamId === myTeamId;
    return true;
  };

  async function submitRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!recordTarget || !reason.trim()) return;
    setSaving(true);
    try {
      const signedAmount =
        kind === "POSITIVE" ? Math.abs(Number(amount) || 1) : -Math.abs(Number(amount) || 1);
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: recordTarget.id,
          reason: reason.trim(),
          amount: signedAmount,
          note: note.trim() || null,
          category: kind,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setToast(
          isTeacher
            ? `Đã ghi nhận ${signedAmount > 0 ? `+${signedAmount}` : signedAmount}đ cho ${recordTarget.fullName}!`
            : `Đã gửi phiếu ghi nhận cho ${recordTarget.fullName} (chờ GVCN duyệt).`
        );
        setRecordTarget(null);
        setReason("");
        setNote("");
        router.refresh();
      } else {
        setToast(json.error || "Không thể lưu điểm.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-[24px] border border-pink-200/80 bg-gradient-to-br from-white via-pink-50/50 to-rose-50/70 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold text-[#173B82]">
              <Users className="size-5 text-rose-500" />
              Danh sách Lớp 12A6 ({students.length} HS)
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Bấm vào tên học sinh để xem lịch sử điểm{canRecord ? " hoặc ghi nhận điểm nhanh" : ""}.
            </p>
          </div>
        </div>

        {canRecord && !isTeacher && (
          <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs font-semibold text-amber-900">
            {isTeamLeader
              ? `🌟 Quyền Tổ trưởng (${POSITION_LABEL[myRole] ?? myRole}): Bạn có thể bấm Chấm điểm (+/-) cho thành viên trong tổ mình. Phiếu sẽ gửi GVCN duyệt.`
              : `🌟 Quyền Ban Cán Sự (${POSITION_LABEL[myRole] ?? myRole}): Bạn có thể bấm Chấm điểm (+/-) cho thành viên cả lớp. Phiếu sẽ gửi GVCN duyệt.`}
          </div>
        )}

        {toast && (
          <div className="mt-3 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="size-4 shrink-0" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast("")}>
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Search */}
        <div className="relative mt-3">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nhanh tên học sinh..."
            className="w-full rounded-2xl border border-pink-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-hidden focus:border-rose-400"
          />
        </div>

        {/* Team filter pills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTeam("ALL")}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              selectedTeam === "ALL"
                ? "bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white shadow-xs"
                : "border border-pink-200 bg-white text-slate-600 hover:bg-pink-50"
            }`}
          >
            Tất cả ({students.length})
          </button>
          {teams.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTeam(t.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                selectedTeam === t.id
                  ? "bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white shadow-xs"
                  : "border border-pink-200 bg-white text-slate-600 hover:bg-pink-50"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* Student List */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => (
          <div
            key={s.id}
            className="flex items-center justify-between gap-2 rounded-2xl border border-pink-100 bg-white p-2.5 shadow-xs transition hover:border-pink-300"
          >
            <button
              type="button"
              onClick={() => setDetailStudent(s)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-100 to-rose-100 text-sm font-black text-rose-600">
                {s.fullName.trim().split(" ").pop()?.charAt(0) ?? "A"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-slate-800">{s.fullName}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="rounded-full bg-pink-50 px-2 py-0.5 font-bold text-rose-600">
                    {s.teamName}
                  </span>
                  <span>{POSITION_LABEL[s.position] ?? s.position}</span>
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`rounded-xl px-2.5 py-1 text-xs font-black ${
                  s.points >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
                }`}
              >
                {s.points > 0 ? `+${s.points}` : s.points}đ
              </span>

              {canRecordTarget(s) && (
                <button
                  type="button"
                  onClick={() => {
                    setRecordTarget(s);
                    setKind("POSITIVE");
                    setReason("");
                    setAmount("2");
                  }}
                  title="Ghi nhận điểm"
                  className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs hover:brightness-105"
                >
                  <PlusCircle className="size-3.5" />
                  Chấm
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Student Detail Modal (portaled to document.body so AnimatedPage transform never traps fixed positioning) */}
      {detailStudent &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setDetailStudent(null)}
          >
            <div
              className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-pink-200 bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-start justify-between gap-3 border-b border-pink-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#173B82]">{detailStudent.fullName}</h2>
                <p className="text-xs text-slate-500">
                  {detailStudent.teamName} • {POSITION_LABEL[detailStudent.position] ?? detailStudent.position} •{" "}
                  <strong className="text-rose-600">{detailStudent.points} điểm</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-pink-50"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {detailStudent.logs.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Chưa có lượt ghi nhận điểm nào.
                </p>
              ) : (
                detailStudent.logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-pink-100 bg-pink-50/40 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800">{log.reason}</p>
                      {log.note && <p className="text-[11px] text-slate-500">{log.note}</p>}
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 font-black ${
                        log.amount >= 0
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {log.amount > 0 ? `+${log.amount}` : log.amount}đ
                    </span>
                  </div>
                ))
              )}
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* Record Point Modal (portaled to document.body) */}
      {recordTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setRecordTarget(null)}
          >
            <form
              onSubmit={submitRecord}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl border border-pink-200 bg-white p-5 shadow-2xl"
            >
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-base font-extrabold text-[#173B82]">
                  <Sparkles className="size-4 text-rose-500" />
                  Ghi nhận điểm
                </h2>
                <p className="text-xs text-slate-500">Học sinh: {recordTarget.fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => setRecordTarget(null)}
                className="rounded-xl p-1 text-slate-400 hover:bg-pink-50"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setKind("POSITIVE")}
                className={`rounded-2xl py-2 text-xs font-extrabold transition ${
                  kind === "POSITIVE"
                    ? "bg-emerald-500 text-white shadow-xs"
                    : "border border-slate-200 text-slate-600"
                }`}
              >
                + Cộng điểm
              </button>
              <button
                type="button"
                onClick={() => setKind("NEGATIVE")}
                className={`rounded-2xl py-2 text-xs font-extrabold transition ${
                  kind === "NEGATIVE"
                    ? "bg-rose-500 text-white shadow-xs"
                    : "border border-slate-200 text-slate-600"
                }`}
              >
                − Trừ điểm
              </button>
            </div>

            {filteredCriteria.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-bold text-slate-500">Chọn nhanh tiêu chí:</p>
                <div className="flex flex-wrap gap-1.5">
                  {filteredCriteria.slice(0, 6).map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => {
                        setReason(c.label);
                        setAmount(String(Math.abs(c.points)));
                      }}
                      className="rounded-full border border-pink-200 bg-pink-50/70 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-pink-100"
                    >
                      {c.label} ({kind === "POSITIVE" ? `+${c.points}` : `-${c.points}`}đ)
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 block text-[11px] font-bold text-slate-600">Lý do</label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="VD: Phát biểu xây dựng bài"
                  className="w-full rounded-xl border border-pink-200 px-3 py-2 text-xs outline-hidden focus:border-rose-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">Số điểm</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3 py-2 text-xs font-bold outline-hidden focus:border-rose-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600">Ghi chú thêm</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Không bắt buộc..."
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-xs outline-hidden focus:border-rose-400"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] py-3 text-xs font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : isTeacher ? "Xác nhận ghi điểm" : "Gửi phiếu chờ GVCN duyệt"}
            </button>
          </form>
        </div>,
          document.body
        )}
    </div>
  );
}
