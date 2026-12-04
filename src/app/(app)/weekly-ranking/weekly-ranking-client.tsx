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
          <h1 className="flex items-center gap-2 text-xl font-black text-[#173B82]">
            <Trophy className="size-6 text-amber-500" />
            <span>Xếp Hạng Thi Đua Hàng Tuần</span>
          </h1>
          <p className="text-xs text-slate-500">Tổng hợp điểm thi đua Tổ và Cá nhân theo tuần/kỳ</p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="rounded-2xl border border-pink-200 bg-white px-3.5 py-2.5 text-xs font-extrabold text-[#173B82] shadow-2xs"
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
            className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
          >
            <Download className="size-4" />
            <span>Xuất Excel</span>
          </button>
        </div>
      </div>

      {/* TOP 3 PODIUM */}
      {first && (
        <div className="rounded-3xl bg-gradient-to-br from-[#EC4899] via-[#F43F5E] to-[#7C3AED] p-5 text-white shadow-lg sm:p-6">
          <div className="mb-4 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3 py-1 text-[11px] font-black text-slate-900">
              <Crown className="size-3.5 fill-current" />
              <span>VINH DANH TOP 3 — {periodLabel.toUpperCase()}</span>
            </span>
          </div>

          <div className="mx-auto grid max-w-2xl grid-cols-3 items-end gap-2 sm:gap-4">
            {second ? (
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-11 items-center justify-center rounded-2xl bg-white/20 text-base font-black sm:size-14">
                  {second.fullName.charAt(0)}
                </div>
                <div className="truncate px-1 text-[11px] font-extrabold sm:text-xs">{second.fullName}</div>
                <div className="mt-2 rounded-t-2xl bg-white/20 py-4 backdrop-blur-xs">
                  <div className="text-[10px] font-black">HẠNG 2</div>
                  <div className="text-base font-black sm:text-lg">{second.points}đ</div>
                </div>
              </div>
            ) : (
              <div />
            )}

            <div className="text-center">
              <div className="mb-0.5 text-xl">👑</div>
              <div className="mx-auto mb-1.5 flex size-14 items-center justify-center rounded-2xl bg-amber-300 text-xl font-black text-slate-900 shadow-md sm:size-16">
                {first.fullName.charAt(0)}
              </div>
              <div className="truncate px-1 text-xs font-black text-amber-200 sm:text-sm">{first.fullName}</div>
              <div className="mt-2 rounded-t-2xl bg-amber-300 py-6 text-slate-900 shadow-md">
                <div className="text-[10px] font-black">QUÁN QUÂN</div>
                <div className="text-lg font-black sm:text-2xl">{first.points}đ</div>
              </div>
            </div>

            {third ? (
              <div className="text-center">
                <div className="mx-auto mb-1.5 flex size-11 items-center justify-center rounded-2xl bg-white/20 text-base font-black sm:size-14">
                  {third.fullName.charAt(0)}
                </div>
                <div className="truncate px-1 text-[11px] font-extrabold sm:text-xs">{third.fullName}</div>
                <div className="mt-2 rounded-t-2xl bg-white/15 py-3 backdrop-blur-xs">
                  <div className="text-[10px] font-black">HẠNG 3</div>
                  <div className="text-base font-black sm:text-lg">{third.points}đ</div>
                </div>
              </div>
            ) : (
              <div />
            )}
          </div>
        </div>
      )}

      {/* TEAM RANKING */}
      <div className="rounded-3xl border border-pink-100 bg-white p-5 shadow-xs">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-black text-[#173B82]">
          <Users className="size-4 text-rose-500" />
          <span>Xếp Hạng Các Tổ ({periodLabel})</span>
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {rankedTeams.map((t, idx) => (
            <div
              key={t.id}
              className={`rounded-2xl border p-4 ${
                idx === 0
                  ? "border-amber-300 bg-gradient-to-br from-amber-200 to-amber-400 text-slate-900"
                  : "border-pink-100 bg-[#FFF7FA] text-slate-800"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-black">
                <span>{idx === 0 ? "👑 Hạng 1" : `Hạng #${idx + 1}`}</span>
                <Medal className="size-4 opacity-70" />
              </div>
              <div className="mt-1 text-base font-black">{t.name}</div>
              <div className="mt-0.5 text-xl font-black">{t.points}đ</div>
              <div className="text-[11px] opacity-80">{t.count} thành viên</div>
            </div>
          ))}
        </div>
      </div>

      {/* INDIVIDUAL LIST (MOBILE CARDS + DESKTOP TABLE) */}
      <div className="rounded-3xl border border-pink-100 bg-white p-4 shadow-xs sm:p-5">
        <h2 className="mb-3 text-sm font-black text-[#173B82]">
          Bảng Điểm Cá Nhân ({rankedStudents.length} học sinh)
        </h2>

        <div className="space-y-2 sm:hidden">
          {rankedStudents.map((s, idx) => (
            <div key={s.id} className="flex items-center justify-between rounded-2xl border border-pink-100 bg-[#FFFDF9] p-3">
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-slate-900">
                  #{idx + 1} {s.fullName}
                </div>
                <div className="text-[10px] text-slate-500">
                  {s.teamName} • +{s.praises} khen / -{s.reminders} nhắc
                </div>
              </div>
              <span className="shrink-0 rounded-xl bg-pink-50 px-2.5 py-1 text-xs font-black text-rose-600">
                {s.points}đ
              </span>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-pink-100 font-extrabold text-slate-500">
                <th className="px-3 py-2.5">Hạng</th>
                <th className="px-3 py-2.5">Học sinh</th>
                <th className="px-3 py-2.5">Tổ</th>
                <th className="px-3 py-2.5 text-center">Khen</th>
                <th className="px-3 py-2.5 text-center">Nhắc</th>
                <th className="px-3 py-2.5 text-right">Tổng điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-50">
              {rankedStudents.map((s, idx) => (
                <tr key={s.id} className="hover:bg-pink-50/40">
                  <td className="px-3 py-2.5 font-black text-rose-600">#{idx + 1}</td>
                  <td className="px-3 py-2.5 font-bold text-slate-900">{s.fullName}</td>
                  <td className="px-3 py-2.5 text-slate-600">{s.teamName}</td>
                  <td className="px-3 py-2.5 text-center font-bold text-emerald-600">{s.praises}</td>
                  <td className="px-3 py-2.5 text-center font-bold text-rose-600">{s.reminders}</td>
                  <td className="px-3 py-2.5 text-right font-black text-[#173B82]">{s.points}đ</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
