"use client";

import { useMemo, useState } from "react";
import { Download, Crown, Trophy, Users, Medal } from "lucide-react";
import * as XLSX from "xlsx";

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
      .sort((a, b) => b.points - a.points || b.praises - a.praises || a.fullName.localeCompare(b.fullName, "vi"));

    const rankedTeams = teams
      .map((t) => {
        const members = rankedStudents.filter((s) => s.teamId === t.id);
        const points = members.reduce((sum, m) => sum + m.points, 0);
        const praises = members.reduce((sum, m) => sum + m.praises, 0);
        const reminders = members.reduce((sum, m) => sum + m.reminders, 0);
        return { id: t.id, name: t.name, count: members.length, points, praises, reminders };
      })
      .sort((a, b) => b.points - a.points);

    return { rankedStudents, rankedTeams };
  }, [students, teams, transactions, selectedPeriod]);

  const periodLabel =
    selectedPeriod === "ALL" ? "Toàn kỳ" : periods.find((p) => p.id === selectedPeriod)?.name ?? "Tuần";

  const handleExport = () => {
    const rows = rankedStudents.map((s, idx) => ({
      "Hạng": idx + 1,
      "Họ và tên": s.fullName,
      "Tổ": s.teamName,
      "Điểm": s.points,
      "Lượt khen": s.praises,
      "Nhắc nhở": s.reminders,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "XepHang");
    XLSX.writeFile(wb, `XepHang_${className}_${periodLabel.replace(/\s+/g, "_")}.xlsx`);
  };

  const first = rankedStudents[0];
  const second = rankedStudents[1];
  const third = rankedStudents[2];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
            <Trophy className="size-6 text-rose-500" />
            <span>Xếp hạng thi đua</span>
          </h1>
          <p className="text-xs text-slate-500">Tổng hợp điểm thi đua Tổ và Cá nhân theo tuần/kỳ</p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs outline-hidden focus:border-rose-400"
          >
            <option value="ALL">Tất cả các tuần</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.isActive ? "(Hiện tại)" : ""}
              </option>
            ))}
          </select>

          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700"
          >
            <Download className="size-4" />
            <span>Xuất Excel</span>
          </button>
        </div>
      </div>

      {/* TOP 3 PODIUM — only crown when there are actual positive points */}
      {first && first.points > 0 ? (
        <div className="rounded-2xl bg-gradient-to-br from-rose-500 via-pink-500 to-rose-400 p-5 text-white shadow-[0_8px_24px_rgba(244,63,94,0.2)] sm:p-6">
          <div className="mb-4 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
              <Crown className="size-3.5 fill-current" />
              <span>VINH DANH TOP 3 — {periodLabel.toUpperCase()}</span>
            </span>
          </div>

          <div className="mx-auto grid max-w-2xl grid-cols-3 items-end gap-2 sm:gap-4">
            {second && second.points > 0 ? (
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-11 items-center justify-center rounded-full bg-white/20 text-base font-bold sm:size-14">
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
              <div className="mb-0.5 text-xl">👑</div>
              <div className="mx-auto mb-1.5 flex size-14 items-center justify-center rounded-full bg-amber-300 text-xl font-bold text-slate-900 shadow-md sm:size-16">
                {first.fullName.charAt(0)}
              </div>
              <div className="truncate px-1 text-xs font-bold text-amber-100 sm:text-sm">{first.fullName}</div>
              <div className="mt-2 rounded-t-2xl bg-amber-300 py-6 text-slate-900 shadow-md">
                <div className="text-[10px] font-bold">HẠNG #1</div>
                <div className="text-lg font-bold tabular-nums sm:text-2xl">{first.points}đ</div>
              </div>
            </div>

            {third && third.points > 0 ? (
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-11 items-center justify-center rounded-full bg-white/20 text-base font-bold sm:size-14">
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
        <div className="rounded-2xl border border-slate-200/75 bg-white p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <Trophy className="mx-auto mb-2 size-7 text-rose-400" />
          <p className="text-sm font-semibold text-slate-800">Chưa có điểm thi đua trong {periodLabel}</p>
          <p className="mt-0.5 text-xs text-slate-500">Bảng vinh danh Top 3 sẽ tự động hiện khi lớp bắt đầu ghi nhận điểm.</p>
        </div>
      )}

      {/* TEAM RANKING */}
      <div className="rounded-2xl border border-slate-200/75 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
          <Users className="size-4 text-rose-500" />
          <span>Xếp hạng các tổ ({periodLabel})</span>
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {rankedTeams.map((t, idx) => {
            const isLeader = idx === 0 && t.points > 0;
            return (
              <div
                key={t.id}
                className={`rounded-2xl border p-4 ${
                  isLeader
                    ? "border-rose-200 bg-rose-50/70 text-slate-900"
                    : "border-slate-200/75 bg-slate-50/60 text-slate-800"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className={isLeader ? "text-rose-600" : "text-slate-500"}>
                    {isLeader ? "👑 Hạng #1" : `Hạng #${idx + 1}`}
                  </span>
                  <Medal className={`size-4 ${isLeader ? "text-rose-500" : "text-slate-400"}`} />
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">{t.name}</div>
                <div className="mt-0.5 text-xl font-bold tabular-nums text-slate-900">{t.points}đ</div>
                <div className="text-[11px] text-slate-500">{t.count} thành viên</div>
              </div>
            );
          })}
        </div>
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
