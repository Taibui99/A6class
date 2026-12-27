"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  CheckCircle2,
  Sparkles,
  CheckSquare,
  Square,
  Zap,
} from "lucide-react";
import { FormSelect } from "@/components/ui/form-select";
import { PageHero } from "@/components/layout/page-hero";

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

  // Batch & Single Record Modal
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recordTargets, setRecordTargets] = useState<StudentItem[]>([]);

  const [kind, setKind] = useState<"POSITIVE" | "NEGATIVE">("POSITIVE");
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("2");
  const [note, setNote] = useState("");
  const [localStudents, setLocalStudents] = useState<StudentItem[]>(students);

  useEffect(() => {
    setLocalStudents(students);
  }, [students]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [popState, setPopState] = useState<{ id: string; delta: number } | null>(null);
  const [scoreFilter, setScoreFilter] = useState<"ALL" | "POSITIVE" | "ZERO" | "NEGATIVE">("ALL");
  const [sortBy, setSortBy] = useState<"NAME" | "HIGHEST" | "LOWEST">("NAME");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (recordTargets.length > 0) {
        setRecordTargets([]);
      } else if (detailStudent) {
        setDetailStudent(null);
      } else if (batchMode) {
        setBatchMode(false);
        setSelectedIds([]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [recordTargets.length, detailStudent, batchMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return localStudents
      .filter((s) => {
        if (selectedTeam !== "ALL" && s.teamId !== selectedTeam) return false;
        if (q && !s.fullName.toLowerCase().includes(q)) return false;
        if (scoreFilter === "POSITIVE" && s.points <= 0) return false;
        if (scoreFilter === "ZERO" && s.points !== 0) return false;
        if (scoreFilter === "NEGATIVE" && s.points >= 0) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "HIGHEST") return b.points - a.points || a.fullName.localeCompare(b.fullName, "vi");
        if (sortBy === "LOWEST") return a.points - b.points || a.fullName.localeCompare(b.fullName, "vi");
        const rank = (pos: string) => (pos === "TEAM_LEADER" ? 0 : pos === "TEAM_VICE_LEADER" ? 1 : 2);
        return (
          a.teamName.localeCompare(b.teamName, "vi") ||
          rank(a.position) - rank(b.position) ||
          a.fullName.localeCompare(b.fullName, "vi")
        );
      });
  }, [localStudents, selectedTeam, query, scoreFilter, sortBy]);

  const summaryStats = useMemo(() => {
    const totalPts = filtered.reduce((acc, s) => acc + s.points, 0);
    const positiveCount = filtered.filter((s) => s.points > 0).length;
    const negativeCount = filtered.filter((s) => s.points < 0).length;
    return { totalPts, positiveCount, negativeCount };
  }, [filtered]);

  const filteredCriteria = criteria.filter((c) => c.kind === kind);

  const canRecordTarget = (s: StudentItem) => {
    if (!canRecord) return false;
    if (isTeacher) return true;
    if (s.id === myUserId) return false;
    if (isTeamLeader) return s.teamId === myTeamId;
    return true;
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllVisible = () => {
    const recordableIds = filtered.filter(canRecordTarget).map((s) => s.id);
    const allSelected =
      recordableIds.length > 0 && recordableIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : recordableIds);
  };

  async function quickOneTap(s: StudentItem, delta: number, quickReason: string) {
    // Optimistic 0ms UI update for teachers
    if (isTeacher) {
      setLocalStudents((prev) =>
        prev.map((item) =>
          item.id === s.id
            ? {
                ...item,
                points: item.points + delta,
                logs: [
                  {
                    id: `opt-${Date.now()}`,
                    amount: delta,
                    reason: quickReason,
                    note: null,
                    createdAt: new Date().toISOString(),
                  },
                  ...item.logs,
                ],
              }
            : item
        )
      );
      setPopState({ id: s.id, delta });
      setTimeout(() => setPopState(null), 650);
      setToast(`Đã ghi nhanh ${delta > 0 ? `+${delta}` : delta}đ cho ${s.fullName}!`);
    }

    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserIds: [s.id],
          reason: quickReason,
          amount: delta,
          category: delta > 0 ? "POSITIVE" : "NEGATIVE",
        }),
      });
      const json = await res.json();
      if (res.ok) {
        if (!isTeacher) {
          setToast(
            `Đã gửi phiếu ${delta > 0 ? `+${delta}` : delta}đ cho ${s.fullName} (chờ GVCN duyệt).`
          );
        }
        router.refresh();
      } else {
        if (isTeacher) setLocalStudents(students);
        setToast(json.error || "Không thể ghi nhận.");
      }
    } catch {
      if (isTeacher) setLocalStudents(students);
      setToast("Lỗi kết nối máy chủ.");
    }
  }

  async function submitRecord(e: React.FormEvent) {
    e.preventDefault();
    if (recordTargets.length === 0 || !reason.trim()) return;
    setSaving(true);
    try {
      const signedAmount =
        kind === "POSITIVE" ? Math.abs(Number(amount) || 1) : -Math.abs(Number(amount) || 1);
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserIds: recordTargets.map((t) => t.id),
          reason: reason.trim(),
          amount: signedAmount,
          note: note.trim() || null,
          category: kind,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        const label =
          recordTargets.length === 1
            ? recordTargets[0].fullName
            : `${recordTargets.length} học sinh`;
        setToast(
          isTeacher
            ? `Đã ghi nhận ${signedAmount > 0 ? `+${signedAmount}` : signedAmount}đ cho ${label}!`
            : `Đã gửi phiếu cho ${label} (chờ GVCN duyệt).`
        );
        setRecordTargets([]);
        setSelectedIds([]);
        setBatchMode(false);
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
      <PageHero
        badge="🌸 THÀNH VIÊN & CHẤM ĐIỂM"
        title={`Danh sách Lớp 12A6 (${students.length} HS)`}
        subtitle={`Bấm vào tên học sinh để xem lịch sử điểm${canRecord ? " • Bấm + / − để chọn lý do cộng trừ điểm, hoặc Chấm hàng loạt" : ""}.`}
        right={
          canRecord ? (
            <button
              type="button"
              onClick={() => {
                setBatchMode(!batchMode);
                setSelectedIds([]);
              }}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                batchMode
                  ? "bg-slate-900 text-white shadow-xs"
                  : "border border-rose-200 bg-white text-rose-600 shadow-2xs hover:bg-rose-50"
              }`}
            >
              <CheckSquare className="size-4" />
              {batchMode ? "Thoát chọn nhiều" : "Chấm hàng loạt"}
            </button>
          ) : undefined
        }
      />

      {/* iOS Search + Segmented Control */}
      <div className="space-y-2.5">
        {canRecord && !isTeacher && (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-xs font-medium text-amber-900">
            {isTeamLeader
              ? `Quyền ${POSITION_LABEL[myRole] ?? myRole}: Chấm điểm cho thành viên tổ mình (gửi GVCN duyệt).`
              : `Quyền ${POSITION_LABEL[myRole] ?? myRole}: Chấm điểm cho cả lớp (gửi GVCN duyệt).`}
          </div>
        )}

        {toast && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="size-4 shrink-0" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast("")}>
              <X className="size-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm học sinh..."
              className="w-full rounded-xl border border-slate-200/80 bg-white py-2.5 pl-10 pr-4 text-sm outline-hidden transition focus:border-rose-400"
            />
          </div>
          {batchMode && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllVisible}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Chọn cả nhóm
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  const targets = students.filter((s) => selectedIds.includes(s.id));
                  setRecordTargets(targets);
                  setKind("POSITIVE");
                  setReason("");
                  setAmount("2");
                }}
                className="rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-bold text-white shadow-xs disabled:opacity-40"
              >
                Chấm ({selectedIds.length})
              </button>
            </div>
          )}
        </div>

        {/* Live Summary Strip + Smart Filters */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-pink-200/70 bg-gradient-to-br from-pink-50/80 to-white px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Đang hiển thị</p>
            <p className="text-base font-bold tabular-nums text-slate-900">{filtered.length} học sinh</p>
          </div>
          <div className="rounded-2xl border border-sky-200/70 bg-gradient-to-br from-sky-50/80 to-white px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Tổng điểm nhóm</p>
            <p className="text-base font-bold tabular-nums text-sky-700">
              {summaryStats.totalPts > 0 ? `+${summaryStats.totalPts}` : summaryStats.totalPts}đ
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/80 to-white px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-slate-500">Tích cực / Nhắc</p>
            <p className="text-base font-bold tabular-nums text-amber-800">
              {summaryStats.positiveCount} / {summaryStats.negativeCount}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "Tất cả điểm" },
                { id: "POSITIVE", label: "Điểm dương (+)" },
                { id: "ZERO", label: "Chưa có (0đ)" },
                { id: "NEGATIVE", label: "Cần nhắc (−)" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setScoreFilter(f.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  scoreFilter === f.id
                    ? "bg-sky-500 text-white shadow-2xs"
                    : "border border-pink-100 bg-white text-slate-600 hover:bg-pink-50/60"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <FormSelect
            value={sortBy}
            onChange={(v) => setSortBy(v as "NAME" | "HIGHEST" | "LOWEST")}
            options={[
              { value: "NAME", label: "Sắp xếp: Tên A–Z" },
              { value: "HIGHEST", label: "Điểm: Cao → Thấp" },
              { value: "LOWEST", label: "Điểm: Thấp → Cao" },
            ]}
            ariaLabel="Sắp xếp danh sách"
            className="h-9 rounded-xl border border-pink-100 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
          />
        </div>

        {/* Soft Segmented Control (Desktop) & Scrollable Pills (Mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 md:grid md:grid-cols-5 md:rounded-xl md:bg-pink-50/70 md:p-1 md:ring-1 md:ring-pink-100 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => setSelectedTeam("ALL")}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition md:rounded-lg md:px-2 ${
              selectedTeam === "ALL"
                ? "bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-2xs md:bg-white md:bg-none md:text-pink-600"
                : "border border-pink-100 bg-white text-slate-600 hover:text-slate-900 md:border-0 md:bg-transparent md:text-slate-500"
            }`}
          >
            Tất cả
          </button>
          {teams.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTeam(t.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition md:rounded-lg md:px-2 ${
                selectedTeam === t.id
                  ? "bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-2xs md:bg-white md:bg-none md:text-pink-600"
                  : "border border-pink-100 bg-white text-slate-600 hover:text-slate-900 md:border-0 md:bg-transparent md:text-slate-500"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* Student Directory — Lotus Soft Card with +1 Animation */}
      {filtered.length === 0 ? (
        <div className="soft-card px-4 py-12 text-center text-sm text-slate-400">
          Không tìm thấy học sinh phù hợp.
        </div>
      ) : (
        <div className="soft-card anim-tab divide-y divide-pink-100/50 overflow-hidden">
          {filtered.map((s, idx) => {
            const allowRecord = canRecordTarget(s);
            const isSelected = selectedIds.includes(s.id);
            const isOfficer = s.position !== "STUDENT";
            const popped = popState?.id === s.id ? popState.delta : null;
            const praiseLogs = s.logs.filter((l) => l.amount > 0).length;
            const remindLogs = s.logs.filter((l) => l.amount < 0).length;

            return (
              <div
                key={s.id}
                className={`relative flex items-center justify-between gap-3 px-4 py-3 transition ${
                  isSelected ? "bg-pink-50/70" : "hover:bg-pink-50/35"
                }`}
              >
                <button
                  type="button"
                  onClick={() => (batchMode && allowRecord ? toggleSelect(s.id) : setDetailStudent(s))}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left transition active:scale-[0.985]"
                >
                  {batchMode && allowRecord ? (
                    <span className="shrink-0 text-pink-500">
                      {isSelected ? <CheckSquare className="size-5" /> : <Square className="size-5 text-slate-300" />}
                    </span>
                  ) : (
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        idx % 3 === 0
                          ? "bg-pink-100 text-pink-700"
                          : idx % 3 === 1
                            ? "bg-sky-100 text-sky-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {s.fullName.trim().split(" ").pop()?.charAt(0) ?? "A"}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-slate-900">{s.fullName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      <span className="font-medium text-slate-600">{s.teamName}</span>
                      {" · "}
                      <span className={isOfficer ? "font-semibold text-amber-700" : ""}>
                        {POSITION_LABEL[s.position] ?? s.position}
                      </span>
                      {(praiseLogs > 0 || remindLogs > 0) && (
                        <span className="ml-1.5 text-slate-400">
                          · +{praiseLogs} khen / {remindLogs} nhắc
                        </span>
                      )}
                    </p>
                  </div>
                </button>

                <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {popped !== null && (
                    <span
                      className={`anim-float pointer-events-none absolute -top-3 right-16 text-xs font-bold ${
                        popped > 0 ? "text-sky-600" : "text-rose-600"
                      }`}
                    >
                      {popped > 0 ? `+${popped}` : popped}đ
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                      popped !== null ? "anim-pop " : ""
                    }${
                      s.points > 0
                        ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70"
                        : s.points < 0
                          ? "bg-rose-50 text-rose-600 ring-1 ring-rose-200/70"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {s.points > 0 ? `+${s.points}` : s.points}đ
                  </span>

                  {allowRecord && !batchMode && (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setRecordTargets([s]);
                          setKind("POSITIVE");
                          setReason("");
                          setAmount("1");
                        }}
                        title="Cộng điểm (chọn lý do)"
                        className="inline-flex items-center rounded-xl bg-gradient-to-r from-sky-400 to-sky-500 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:brightness-105 active:scale-90 disabled:opacity-40"
                      >
                        <Zap className="mr-0.5 size-3" />
                        + Cộng
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setRecordTargets([s]);
                          setKind("NEGATIVE");
                          setReason("");
                          setAmount("1");
                        }}
                        title="Trừ điểm (chọn lý do)"
                        className="inline-flex items-center rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition hover:bg-rose-100 active:scale-90 disabled:opacity-40"
                      >
                        − Trừ
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Student Detail Modal */}
      {detailStudent &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="anim-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4"
            onClick={() => setDetailStudent(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Chi tiết học sinh ${detailStudent.fullName}`}
              className="anim-sheet max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-pink-100 bg-white p-5 pb-[calc(20px+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:pb-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-200 sm:hidden" />
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{detailStudent.fullName}</h2>
                  <p className="text-xs text-slate-500">
                    {detailStudent.teamName} • {POSITION_LABEL[detailStudent.position] ?? detailStudent.position} •{" "}
                    <strong className="text-rose-600">{detailStudent.points} điểm</strong>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Đóng"
                  onClick={() => setDetailStudent(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-pink-200/80 bg-pink-50/50 p-2.5 text-center">
                  <p className="text-[10px] font-medium text-slate-500">Tổng điểm</p>
                  <p className="text-base font-extrabold tabular-nums text-pink-600">
                    {detailStudent.points > 0 ? `+${detailStudent.points}` : detailStudent.points}đ
                  </p>
                </div>
                <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-2.5 text-center">
                  <p className="text-[10px] font-medium text-slate-500">Lượt khen</p>
                  <p className="text-base font-extrabold tabular-nums text-sky-700">
                    {detailStudent.logs.filter((l) => l.amount > 0).length}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-2.5 text-center">
                  <p className="text-[10px] font-medium text-slate-500">Lượt nhắc</p>
                  <p className="text-base font-extrabold tabular-nums text-amber-800">
                    {detailStudent.logs.filter((l) => l.amount < 0).length}
                  </p>
                </div>
              </div>

              <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
                {detailStudent.logs.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    Chưa có lượt ghi nhận điểm nào.
                  </p>
                ) : (
                  detailStudent.logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-pink-100/70 bg-pink-50/30 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">{log.reason}</p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(log.createdAt).toLocaleString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {log.note ? ` · ${log.note}` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-lg px-2 py-0.5 font-bold tabular-nums ${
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

              {canRecordTarget(detailStudent) && (
                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      const target = detailStudent;
                      setDetailStudent(null);
                      setRecordTargets([target]);
                      setKind("POSITIVE");
                      setReason("");
                      setAmount("1");
                    }}
                    className="flex-1 rounded-xl bg-sky-500 py-2.5 text-xs font-bold text-white transition hover:bg-sky-600 disabled:opacity-40"
                  >
                    + Cộng điểm
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      const target = detailStudent;
                      setDetailStudent(null);
                      setRecordTargets([target]);
                      setKind("NEGATIVE");
                      setReason("");
                      setAmount("1");
                    }}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-40"
                  >
                    − Trừ điểm
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailStudent;
                      setDetailStudent(null);
                      setRecordTargets([target]);
                      setKind("POSITIVE");
                      setReason("");
                      setAmount("2");
                    }}
                    className="flex-1 rounded-xl bg-rose-500 py-2.5 text-xs font-bold text-white hover:bg-rose-600"
                  >
                    Chấm điểm chi tiết
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Record Point Modal (Single or Batch) */}
      {recordTargets.length > 0 &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="anim-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4"
            onClick={() => setRecordTargets([])}
          >
            <form
              role="dialog"
              aria-modal="true"
              aria-label="Ghi nhận điểm"
              onSubmit={submitRecord}
              onClick={(e) => e.stopPropagation()}
              className="anim-sheet max-h-[88dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl border border-pink-100 bg-white p-5 pb-[calc(20px+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:pb-5"
            >
              <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-zinc-200 sm:hidden" />
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                    <Sparkles className="size-4 text-rose-500" />
                    Ghi nhận điểm
                  </h2>
                  <p className="text-xs text-slate-500">
                    {recordTargets.length === 1
                      ? `Học sinh: ${recordTargets[0].fullName}`
                      : `Đang chấm cho ${recordTargets.length} học sinh đã chọn`}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Đóng"
                  onClick={() => setRecordTargets([])}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setKind("POSITIVE")}
                  className={`min-h-[42px] rounded-2xl py-2 text-xs font-extrabold transition-colors ${
                    kind === "POSITIVE"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  + Điểm tốt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setKind("NEGATIVE");
                    setAmount("1");
                  }}
                  className={`min-h-[42px] rounded-2xl py-2 text-xs font-extrabold transition-colors ${
                    kind === "NEGATIVE"
                      ? "bg-rose-500 text-white shadow-xs"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  ! Ghi vi phạm
                </button>
              </div>

              {filteredCriteria.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-slate-500">
                    {kind === "POSITIVE" ? "Chọn nhanh tiêu chí điểm tốt:" : "Chọn nhanh lỗi vi phạm (chỉ đếm lần):"}
                  </p>
                  <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {filteredCriteria.map((c) => (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => {
                          setReason(c.label);
                          setAmount(kind === "NEGATIVE" ? "1" : String(Math.abs(c.points)));
                        }}
                        className={`min-h-[34px] rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                          kind === "POSITIVE"
                            ? "border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100"
                            : "border-rose-200 bg-rose-50/80 text-rose-700 hover:bg-rose-100"
                        }`}
                      >
                        {kind === "POSITIVE" ? `${c.label} (+${c.points}đ)` : c.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    {kind === "POSITIVE" ? "Lý do cộng điểm tốt" : "Nội dung vi phạm"}
                  </label>
                  <input
                    type="text"
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={kind === "POSITIVE" ? "VD: Phát biểu xây dựng bài" : "VD: Đi học trễ"}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-hidden focus:border-rose-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    {kind === "POSITIVE" ? "Điểm tốt" : "Số lần"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold outline-hidden focus:border-rose-400"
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
                {saving
                  ? "Đang lưu..."
                  : isTeacher
                    ? `Xác nhận ghi điểm (${recordTargets.length} HS)`
                    : `Gửi phiếu chờ GVCN duyệt (${recordTargets.length} HS)`}
              </button>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
