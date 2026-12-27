"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Download, Crown, Trophy, Medal, Sparkles, ShieldCheck } from "lucide-react";
import { exportStyledRankingWorkbook } from "@/lib/excel-styled";
import { ListArtIcon, RankArtIcon } from "@/components/ui/lotus-icons";

type TeamItem = { id: string; name: string };
type StudentItem = { id: string; fullName: string; teamId: string | null; teamName: string; role: string };
type PeriodItem = { id: string; name: string; isActive: boolean };
type TxItem = { targetUserId: string; amount: number; periodId: string | null };

function round1(val: number): string {
  return (Math.round(val * 10) / 10).toLocaleString("vi-VN");
}

export function WeeklyRankingClient({
  className,
  teams,
  students,
  periods,
  transactions,
}: {
  className: string;
  teams: TeamItem[];
  students: StudentItem[];
  periods: PeriodItem[];
  transactions: TxItem[];
}) {
  const defaultPeriod = periods.find((p) => p.isActive)?.id ?? periods[0]?.id ?? "ALL";
  const [selectedPeriod, setSelectedPeriod] = useState<string>(defaultPeriod);
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  const periodMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!periodMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (periodMenuRef.current && !periodMenuRef.current.contains(e.target as Node)) {
        setPeriodMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPeriodMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [periodMenuOpen]);

  const { honorTop10, rankedTeams, classStats, allActiveStudents } = useMemo(() => {
    const filteredTx =
      selectedPeriod === "ALL" ? transactions : transactions.filter((t) => t.periodId === selectedPeriod);

    const perStudent = students.map((s) => {
      const list = filteredTx.filter((t) => t.targetUserId === s.id);
      const positivePoints = list.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
      const violationCount = list.filter((t) => t.amount < 0).length;
      const praises = list.filter((t) => t.amount > 0).length;
      return { ...s, positivePoints, violationCount, praises, netPoints: positivePoints };
    });

    // Honor Board Top 10: only members with positivePoints > 0; fewest violations first, then highest positivePoints
    const honorTop10 = perStudent
      .filter((s) => s.positivePoints > 0)
      .sort(
        (a, b) =>
          a.violationCount - b.violationCount ||
          b.positivePoints - a.positivePoints ||
          b.praises - a.praises ||
          a.fullName.localeCompare(b.fullName, "vi")
      )
      .slice(0, 10);

    // Team Competition: ranked by per-member averages so unequal sizes (10/10/9/7 or 10/10/10/8) are fair
    const rankedTeams = teams
      .map((t) => {
        const members = perStudent.filter((s) => s.teamId === t.id);
        const count = members.length || 1;
        const totalPositive = members.reduce((sum, m) => sum + m.positivePoints, 0);
        const totalViolations = members.reduce((sum, m) => sum + m.violationCount, 0);
        const totalPraises = members.reduce((sum, m) => sum + m.praises, 0);
        const avgPositive = totalPositive / count;
        const avgViolations = totalViolations / count;
        return {
          id: t.id,
          name: t.name,
          count: members.length,
          totalPositive,
          totalViolations,
          totalPraises,
          avgPositive,
          avgViolations,
        };
      })
      .sort((a, b) => {
        const aHasData = a.totalPositive > 0 || a.totalViolations > 0;
        const bHasData = b.totalPositive > 0 || b.totalViolations > 0;
        if (aHasData !== bHasData) return aHasData ? -1 : 1;
        return (
          a.avgViolations - b.avgViolations ||
          b.avgPositive - a.avgPositive ||
          a.name.localeCompare(b.name, "vi")
        );
      });

    const totalPositive = perStudent.reduce((s, m) => s + m.positivePoints, 0);
    const totalViolations = perStudent.reduce((s, m) => s + m.violationCount, 0);
    const hasActivity = totalPositive > 0 || totalViolations > 0;

    return {
      honorTop10,
      rankedTeams,
      allActiveStudents: perStudent.filter((s) => s.positivePoints > 0 || s.violationCount > 0),
      classStats: {
        totalPositive,
        totalViolations,
        memberCount: students.length,
        avgPositive: students.length ? totalPositive / students.length : 0,
        hasActivity,
      },
    };
  }, [students, teams, transactions, selectedPeriod]);

  const periodLabel =
    selectedPeriod === "ALL" ? "Toàn kỳ" : periods.find((p) => p.id === selectedPeriod)?.name ?? "Tuần";

  const handleExport = () => {
    exportStyledRankingWorkbook({
      className,
      periodLabel,
      students: allActiveStudents
        .sort((a, b) => a.violationCount - b.violationCount || b.positivePoints - a.positivePoints)
        .map((s) => ({
          fullName: s.fullName,
          teamName: s.teamName,
          points: s.positivePoints,
          praises: s.praises,
          reminders: s.violationCount,
        })),
      teams: rankedTeams.map((t) => ({
        name: t.name,
        count: t.count,
        points: Math.round(t.avgPositive * 10) / 10,
        praises: t.totalPraises,
        reminders: t.totalViolations,
      })),
    });
  };

  const first = honorTop10[0];
  const second = honorTop10[1];
  const third = honorTop10[2];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
            <RankArtIcon className="size-8 shrink-0" />
            <span>Thi đua &amp; Vinh danh</span>
          </h1>
          <p className="text-xs text-slate-500">
            Tổ xếp theo trung bình đầu người · Cá nhân vinh danh Top 10 tiêu biểu
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div ref={periodMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setPeriodMenuOpen((o) => !o)}
              aria-expanded={periodMenuOpen}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
            >
              <span>
                {selectedPeriod === "ALL"
                  ? "Tất cả các tuần"
                  : (() => {
                      const activeP = periods.find((p) => p.id === selectedPeriod);
                      return activeP ? `${activeP.name}${activeP.isActive ? " (Hiện tại)" : ""}` : "Chọn tuần";
                    })()}
              </span>
              <ChevronDown
                className={`size-3.5 text-rose-500 transition-transform duration-200 ${
                  periodMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {periodMenuOpen && (
              <div className="tammi-glass-panel anim-sheet absolute right-0 z-30 mt-1.5 w-52 overflow-hidden rounded-2xl p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPeriod("ALL");
                    setPeriodMenuOpen(false);
                  }}
                  className={`flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    selectedPeriod === "ALL"
                      ? "bg-rose-50 font-bold text-rose-600"
                      : "text-slate-700 hover:bg-slate-100/80"
                  }`}
                >
                  <span>Tất cả các tuần</span>
                  {selectedPeriod === "ALL" && <Check className="size-3.5 text-rose-500" />}
                </button>
                {periods.map((p) => {
                  const active = selectedPeriod === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPeriod(p.id);
                        setPeriodMenuOpen(false);
                      }}
                      className={`flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        active
                          ? "bg-rose-50 font-bold text-rose-600"
                          : "text-slate-700 hover:bg-slate-100/80"
                      }`}
                    >
                      <span className="truncate">
                        {p.name}
                        {p.isActive ? " (Hiện tại)" : ""}
                      </span>
                      {active && <Check className="size-3.5 shrink-0 text-rose-500" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-emerald-700 active:scale-[0.98]"
          >
            <Download className="size-4" />
            <span>Xuất Excel</span>
          </button>
        </div>
      </div>

      {/* Class Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="tammi-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <Sparkles className="size-3.5 text-rose-500" />
            <span>Tổng điểm tốt cả lớp</span>
          </div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
            {classStats.totalPositive}đ
          </div>
          <div className="text-[11px] text-slate-400">
            TB {round1(classStats.avgPositive)}đ / bạn
          </div>
        </div>
        <div className="tammi-card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <ShieldCheck className="size-3.5 text-emerald-600" />
            <span>Lượt vi phạm cả lớp</span>
          </div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
            {classStats.totalViolations} lần
          </div>
          <div className="text-[11px] text-slate-400">
            Không tính điểm trừ
          </div>
        </div>
        <div className="tammi-card col-span-2 p-4 sm:col-span-1">
          <div className="text-[11px] font-semibold text-slate-500">Sĩ số &amp; quy tắc</div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">
            {classStats.memberCount} HS
          </div>
          <div className="text-[11px] text-slate-400">
            4 tổ · Xếp TB đầu người
          </div>
        </div>
      </div>

      {/* TEAM RANKING (Equal-fairness per-member average) */}
      <section className="tammi-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            <ListArtIcon className="size-5 shrink-0" />
            <span>Xếp hạng 4 tổ ({periodLabel})</span>
          </h2>
          <span className="text-[11px] font-medium text-slate-400">
            Ưu tiên TB vi phạm thấp nhất → TB điểm tốt cao nhất
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {rankedTeams.map((t, idx) => {
            const hasData = t.totalPositive > 0 || t.totalViolations > 0;
            const isLeader = idx === 0 && hasData;
            return (
              <div
                key={t.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  isLeader
                    ? "border-rose-200 bg-rose-50/60"
                    : "border-slate-200/80 bg-[#F7F6F3]"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className={isLeader ? "text-rose-600" : "text-slate-500"}>
                    {hasData ? `Hạng #${idx + 1}` : "Chưa có"}
                  </span>
                  <Medal className={`size-4 ${isLeader ? "text-amber-500" : "text-slate-300"}`} />
                </div>
                <div className="mt-1 text-base font-extrabold text-slate-900">{t.name}</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="text-xl font-extrabold tabular-nums text-slate-900">
                    {round1(t.avgPositive)}đ
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">/ bạn</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{t.count} thành viên</span>
                  <span className={t.totalViolations === 0 ? "font-semibold text-emerald-600" : "font-semibold text-rose-600"}>
                    {t.totalViolations} vi phạm
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TOP 10 HONOR BOARD (replaces 1->36 ranking) */}
      <section className="tammi-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Crown className="size-4 text-amber-500" />
              <span>Bảng Vinh Danh Top 10 ({periodLabel})</span>
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Chỉ vinh danh gương mặt tiêu biểu có điểm tốt &gt; 0 (không xếp hạng cả lớp 1→{students.length}).
            </p>
          </div>
          <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600">
            {honorTop10.length}/10 gương mặt
          </span>
        </div>

        {honorTop10.length === 0 ? (
          <div className="rounded-2xl bg-[#F7F6F3] px-4 py-8 text-center">
            <Trophy className="mx-auto mb-2 size-7 text-rose-400" />
            <p className="text-sm font-bold text-slate-800">
              Chưa có thành tích nổi bật trong {periodLabel}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Top 10 sẽ tự động hiện khi có bạn ghi nhận điểm tốt trong tuần.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Compact Top 3 Highlight Cards */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[first, second, third].map((s, idx) =>
                s ? (
                  <div
                    key={s.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3.5 ${
                      idx === 0
                        ? "border-amber-200 bg-amber-50/70"
                        : "border-slate-200/80 bg-[#F7F6F3]"
                    }`}
                  >
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                        idx === 0
                          ? "bg-amber-400 text-amber-950"
                          : idx === 1
                            ? "bg-slate-200 text-slate-800"
                            : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-slate-900">{s.fullName}</div>
                      <div className="text-[11px] text-slate-500">
                        {s.teamName} ·{" "}
                        <span className={s.violationCount === 0 ? "font-semibold text-emerald-600" : "font-semibold text-rose-600"}>
                          {s.violationCount === 0 ? "0 vi phạm" : `${s.violationCount} vi phạm`}
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-extrabold tabular-nums text-rose-600">
                      +{s.positivePoints}đ
                    </span>
                  </div>
                ) : null
              )}
            </div>

            {/* Positions 4..10 */}
            {honorTop10.length > 3 && (
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
                {honorTop10.slice(3).map((s, i) => (
                  <div
                    key={s.id}
                    className="flex min-h-[48px] items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-7 shrink-0 text-center text-xs font-bold tabular-nums text-slate-400">
                        #{i + 4}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                          {s.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {s.teamName} · {s.praises} lượt cộng · {s.violationCount} vi phạm
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-extrabold tabular-nums text-rose-600">
                      +{s.positivePoints}đ
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
