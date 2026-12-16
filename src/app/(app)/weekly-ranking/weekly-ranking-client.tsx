"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Download, Crown, Trophy, Medal } from "lucide-react";
import { exportStyledRankingWorkbook } from "@/lib/excel-styled";
import { ListArtIcon, RankArtIcon } from "@/components/ui/lotus-icons";

type TeamItem = { id: string; name: string };
type StudentItem = { id: string; fullName: string; teamId: string | null; teamName: string; role: string };
type PeriodItem = { id: string; name: string; isActive: boolean };
type TxItem = { targetUserId: string; amount: number; periodId: string | null };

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

  const { rankedStudents, rankedTeams } = useMemo(() => {
    const filteredTx =
      selectedPeriod === "ALL" ? transactions : transactions.filter((t) => t.periodId === selectedPeriod);

    const rankedStudents = students
      .map((s) => {
        const list = filteredTx.filter((t) => t.targetUserId === s.id);
        const points = list.reduce((sum, t) => sum + t.amount, 0);
        const praises = list.filter((t) => t.amount > 0).length;
        const reminders = list.filter((t) => t.amount < 0).length;
        return { ...s, points, praises, reminders };
      })
      .filter((s) => s.points !== 0)
      .sort((a, b) => b.points - a.points || b.praises - a.praises || a.fullName.localeCompare(b.fullName, "vi"));

    const rankedTeams = teams
      .map((t) => {
        const members = rankedStudents.filter((s) => s.teamId === t.id);
        const points = members.reduce((sum, m) => sum + m.points, 0);
        const praises = members.reduce((sum, m) => sum + m.praises, 0);
        const reminders = members.reduce((sum, m) => sum + m.reminders, 0);
        return { id: t.id, name: t.name, count: members.length, points, praises, reminders };
      })
      .filter((t) => t.points !== 0)
      .sort((a, b) => b.points - a.points);

    return { rankedStudents, rankedTeams };
  }, [students, teams, transactions, selectedPeriod]);

  const periodLabel =
    selectedPeriod === "ALL" ? "Toàn kỳ" : periods.find((p) => p.id === selectedPeriod)?.name ?? "Tuần";

  const handleExport = () => {
    exportStyledRankingWorkbook({
      className,
      periodLabel,
      students: rankedStudents.map((s) => ({
        fullName: s.fullName,
        teamName: s.teamName,
        points: s.points,
        praises: s.praises,
        reminders: s.reminders,
      })),
      teams: rankedTeams.map((t) => ({
        name: t.name,
        count: t.count,
        points: t.points,
        praises: t.praises,
        reminders: t.reminders,
      })),
    });
  };

  const first = rankedStudents[0];
  const second = rankedStudents[1];
  const third = rankedStudents[2];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
            <RankArtIcon className="size-8 shrink-0" />
            <span>Xếp hạng thi đua</span>
          </h1>
          <p className="text-xs text-slate-500">Tổng hợp điểm thi đua Tổ và Cá nhân theo tuần/kỳ</p>
        </div>

        <div className="flex items-center gap-2">
          <div ref={periodMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setPeriodMenuOpen((o) => !o)}
              aria-expanded={periodMenuOpen}
              className="inline-flex items-center gap-2 rounded-2xl border border-pink-200/80 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-2xs transition hover:border-pink-300 hover:bg-pink-50/40 active:scale-[0.98]"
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
                className={`size-3.5 text-pink-500 transition-transform duration-200 ${
                  periodMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {periodMenuOpen && (
              <div className="anim-sheet absolute right-0 z-30 mt-1.5 w-52 overflow-hidden rounded-2xl border border-pink-100 bg-white p-1.5 shadow-xl ring-1 ring-pink-200/50">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPeriod("ALL");
                    setPeriodMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                    selectedPeriod === "ALL"
                      ? "bg-pink-50 font-bold text-pink-600"
                      : "text-slate-700 hover:bg-pink-50/50"
                  }`}
                >
                  <span>Tất cả các tuần</span>
                  {selectedPeriod === "ALL" && <Check className="size-3.5 text-pink-500" />}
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
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                        active
                          ? "bg-pink-50 font-bold text-pink-600"
                          : "text-slate-700 hover:bg-pink-50/50"
                      }`}
                    >
                      <span className="truncate">
                        {p.name}
                        {p.isActive ? " (Hiện tại)" : ""}
                      </span>
                      {active && <Check className="size-3.5 shrink-0 text-pink-500" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:brightness-105 active:scale-[0.98]"
          >
            <Download className="size-4" />
            <span>Xuất Excel</span>
          </button>
        </div>
      </div>

      {/* TOP 3 PODIUM — only crown when there are actual positive points */}
      {first && first.points > 0 ? (
        <div className="lotus-banner rounded-2xl p-5 text-white shadow-sm sm:p-6">
          <div className="mb-4 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
              <Crown className="size-3.5 fill-current" />
              <span>VINH DANH TOP 3 — {periodLabel.toUpperCase()}</span>
            </span>
          </div>

          <div className="mx-auto grid max-w-2xl grid-cols-3 items-end gap-2 sm:gap-4">
            {second && second.points > 0 ? (
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-11 items-center justify-center rounded-full bg-white/25 text-base font-bold sm:size-14">
                  {second.fullName.charAt(0)}
                </div>
                <div className="truncate px-1 text-[11px] font-bold sm:text-xs">{second.fullName}</div>
                <div className="mt-2 rounded-t-2xl bg-white/20 py-4 backdrop-blur-xs">
                  <div className="text-[10px] font-bold">HẠNG #2</div>
                  <div className="text-base font-bold tabular-nums sm:text-lg">{second.points}đ</div>
                </div>
              </div>
            ) : (
              <div />
            )}

            <div className="text-center">
              <div className="mx-auto mb-1.5 flex size-14 items-center justify-center rounded-full bg-amber-200 text-xl font-bold text-amber-900 shadow-md sm:size-16">
                {first.fullName.charAt(0)}
              </div>
              <div className="truncate px-1 text-xs font-bold text-amber-100 sm:text-sm">{first.fullName}</div>
              <div className="mt-2 rounded-t-2xl bg-amber-200 py-6 text-amber-950 shadow-md">
                <div className="text-[10px] font-bold">HẠNG #1</div>
                <div className="text-lg font-bold tabular-nums sm:text-2xl">{first.points}đ</div>
              </div>
            </div>

            {third && third.points > 0 ? (
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-11 items-center justify-center rounded-full bg-white/25 text-base font-bold sm:size-14">
                  {third.fullName.charAt(0)}
                </div>
                <div className="truncate px-1 text-[11px] font-bold sm:text-xs">{third.fullName}</div>
                <div className="mt-2 rounded-t-2xl bg-white/15 py-3 backdrop-blur-xs">
                  <div className="text-[10px] font-bold">HẠNG #3</div>
                  <div className="text-base font-bold tabular-nums sm:text-lg">{third.points}đ</div>
                </div>
              </div>
            ) : (
              <div />
            )}
          </div>
        </div>
      ) : (
        <div className="soft-card p-6 text-center">
          <Trophy className="mx-auto mb-2 size-7 text-pink-400" />
          <p className="text-sm font-semibold text-slate-800">Chưa có điểm thi đua trong {periodLabel}</p>
          <p className="mt-0.5 text-xs text-slate-500">Bảng vinh danh Top 3 sẽ tự động hiện khi lớp bắt đầu ghi nhận điểm.</p>
        </div>
      )}

      {/* TEAM RANKING */}
      <div className="soft-card p-5">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <ListArtIcon className="size-5 shrink-0" />
          <span>Xếp hạng các tổ ({periodLabel})</span>
        </h2>
        {rankedTeams.length === 0 ? (
          <p className="rounded-2xl bg-pink-50/50 py-5 text-center text-xs font-medium text-slate-500">
            Chưa có tổ nào phát sinh điểm trong {periodLabel}.
          </p>
        ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {rankedTeams.map((t, idx) => {
            const isLeader = idx === 0 && t.points > 0;
            return (
              <div
                key={t.id}
                className={`rounded-2xl border p-4 ${
                  isLeader
                    ? "border-pink-200 bg-gradient-to-br from-pink-50 via-white to-amber-50/70 text-slate-900"
                    : "border-sky-100 bg-sky-50/35 text-slate-800"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className={isLeader ? "text-pink-600" : "text-slate-500"}>
                    Hạng #{idx + 1}
                  </span>
                  <Medal className={`size-4 ${isLeader ? "text-amber-500" : "text-sky-400"}`} />
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">{t.name}</div>
                <div className="mt-0.5 text-xl font-bold tabular-nums text-slate-900">{t.points}đ</div>
                <div className="text-[11px] text-slate-500">{t.count} thành viên</div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* INDIVIDUAL LIST (MOBILE CARDS + DESKTOP TABLE) */}
      <div className="rounded-2xl border border-slate-200/75 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
          Bảng điểm cá nhân ({rankedStudents.length} học sinh)
        </h2>

        <div className="space-y-2 sm:hidden">
          {rankedStudents.map((s, idx) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/50 p-3">
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-slate-900">
                  #{idx + 1} {s.fullName}
                </div>
                <div className="text-[11px] text-slate-500">
                  {s.teamName} • {s.praises} khen • {s.reminders} nhắc
                </div>
              </div>
              <span
                className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${
                  s.points > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : s.points < 0
                      ? "bg-rose-50 text-rose-600"
                      : "bg-slate-100 text-slate-600"
                }`}
              >
                {s.points > 0 ? `+${s.points}` : s.points}đ
              </span>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 font-semibold text-slate-500">
                <th className="px-3 py-2.5">Hạng</th>
                <th className="px-3 py-2.5">Học sinh</th>
                <th className="px-3 py-2.5">Tổ</th>
                <th className="px-3 py-2.5 text-center">Khen</th>
                <th className="px-3 py-2.5 text-center">Nhắc</th>
                <th className="px-3 py-2.5 text-right">Tổng điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rankedStudents.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-50/80">
                  <td className="px-3 py-2.5 font-bold text-rose-600">#{idx + 1}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">{s.fullName}</td>
                  <td className="px-3 py-2.5 text-slate-600">{s.teamName}</td>
                  <td className="px-3 py-2.5 text-center font-semibold text-emerald-600">{s.praises}</td>
                  <td className="px-3 py-2.5 text-center font-semibold text-rose-600">{s.reminders}</td>
                  <td className="px-3 py-2.5 text-right font-bold tabular-nums text-slate-900">{s.points}đ</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
