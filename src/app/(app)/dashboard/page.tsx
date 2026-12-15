import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Gamepad2,
  Sparkles,
  PlusCircle,
  ClipboardCheck,
  BarChart3,
  Settings,
  Trophy,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";

export const dynamic = "force-dynamic";

const BAR_COLORS = [
  "bg-rose-500",
  "bg-pink-400",
  "bg-rose-300",
  "bg-slate-300",
];

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const cls = await prisma.class.findFirst();
  if (!cls) {
    return (
      <div className="rounded-2xl border border-slate-200/70 bg-white p-8 text-center text-sm text-slate-500">
        Chưa có dữ liệu lớp học.
      </div>
    );
  }

  const isTeacher = user.role === "TEACHER" || user.role === "ADMIN";

  const [teams, memberships, transactions, pendingCount, activePeriod, latestDuty] =
    await Promise.all([
      prisma.team.findMany({
        where: { classId: cls.id },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.classMembership.findMany({
        where: {
          classId: cls.id,
          user: { role: "STUDENT", status: "ACTIVE" },
        },
        include: {
          user: { select: { id: true, fullName: true } },
          team: { select: { id: true, name: true } },
        },
      }),
      prisma.pointTransaction.findMany({
        where: { classId: cls.id, approvalStatus: "APPROVED" },
        orderBy: { createdAt: "desc" },
        include: {
          targetUser: { select: { id: true, fullName: true } },
        },
      }),
      prisma.pointTransaction.count({
        where: { classId: cls.id, approvalStatus: "PENDING" },
      }),
      prisma.competitionPeriod.findFirst({
        where: { classId: cls.id, isActive: true },
        orderBy: { startDate: "desc" },
      }),
      prisma.weeklyGameDuty.findFirst({
        where: { classId: cls.id },
        orderBy: { weekNumber: "desc" },
      }),
    ]);

  const pointsByUser = new Map<string, number>();
  for (const tx of transactions) {
    if (!tx.targetUserId) continue;
    pointsByUser.set(
      tx.targetUserId,
      (pointsByUser.get(tx.targetUserId) ?? 0) + tx.amount
    );
  }

  const students = memberships.map((m) => ({
    id: m.user.id,
    fullName: m.user.fullName,
    teamId: m.teamId ?? "",
    teamName: m.team?.name ?? "Chưa phân tổ",
    points: pointsByUser.get(m.user.id) ?? 0,
  }));

  const top6Weekly = [...students]
    .sort((a, b) => b.points - a.points || a.fullName.localeCompare(b.fullName, "vi"))
    .slice(0, 6);

  const groupRanking = teams
    .map((team) => {
      const members = students.filter((s) => s.teamId === team.id);
      const points = members.reduce((sum, s) => sum + s.points, 0);
      return {
        id: team.id,
        groupName: team.name,
        count: members.length,
        points,
      };
    })
    .sort((a, b) => b.points - a.points);

  const topGroup = groupRanking[0];
  const hasAnyGroupPoints = groupRanking.some((g) => g.points > 0);
  const maxGroupPts = Math.max(10, ...groupRanking.map((g) => Math.max(0, g.points)));
  const totalWeeklyPts = students.reduce((sum, s) => sum + s.points, 0);
  const recentActs = transactions.filter((t) => t.targetUserId).slice(0, 5);
  const weekLabel = activePeriod?.name ?? `Tuần ${latestDuty?.weekNumber ?? 13}`;
  const firstName = user.fullName.trim().split(" ").pop() ?? user.fullName;

  const quickActions = [
    { href: "/students", label: "Chấm điểm", icon: PlusCircle, accent: true },
    { href: "/praise", label: "Khen bạn", icon: Sparkles },
    { href: "/approvals", label: isTeacher ? `Duyệt (${pendingCount})` : "Lịch sử", icon: ClipboardCheck },
    { href: "/game-duties", label: "Minigame", icon: Gamepad2 },
    { href: "/stats", label: "Thống kê", icon: BarChart3 },
    ...(isTeacher ? [{ href: "/admin", label: "Quản trị", icon: Settings }] : []),
  ];

  return (
    <div className="space-y-5">
      {/* 1. APPLE LARGE TITLE */}
      <div className="px-0.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-rose-500">
          {weekLabel} · Lớp {cls.name}
        </p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Xin chào, {firstName}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          GVCN Cô Nguyễn Thị Lệ Thanh · {students.length} học sinh
        </p>
      </div>

      {/* 2. SLEEK ROSE-PINK WALLET / METRIC CARD */}
      <div className="rounded-3xl bg-gradient-to-br from-rose-500 via-pink-500 to-rose-400 p-5 text-white shadow-[0_8px_24px_rgba(244,63,94,0.22)]">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="text-[11px] font-medium text-rose-100">Tổng điểm</p>
            <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight sm:text-3xl">
              {totalWeeklyPts > 0 ? `+${totalWeeklyPts}` : totalWeeklyPts}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-rose-100">Dẫn đầu</p>
            <p className="mt-1 truncate text-2xl font-bold tracking-tight sm:text-3xl">
              {hasAnyGroupPoints ? (topGroup?.groupName ?? "Tổ 1") : "Chưa có"}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-rose-100">
              {isTeacher ? "Chờ duyệt" : "Hoạt động"}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight sm:text-3xl">
              {isTeacher ? pendingCount : transactions.length}
            </p>
          </div>
        </div>
      </div>

      {/* 3. QUICK ACTION PILLS (1-TAP SHORTCUTS) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.href}
              href={act.href}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition active:scale-95 ${
                act.accent
                  ? "bg-rose-500 text-white shadow-xs hover:bg-rose-600"
                  : "border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{act.label}</span>
            </Link>
          );
        })}
      </div>

      {/* 4. GROUPED APPLE-STYLE BENTO */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Đua Top Tổ */}
        <Link
          href="/weekly-ranking"
          className="block rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition active:scale-[0.99]"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Trophy className="size-3.5 text-rose-500" />
              Xếp hạng 4 tổ
            </h2>
            <span className="text-[11px] font-semibold text-rose-500">{weekLabel}</span>
          </div>
          <div className="space-y-3">
            {groupRanking.map((g, idx) => {
              const pct =
                g.points > 0
                  ? Math.max(4, Math.round((g.points / maxGroupPts) * 100))
                  : 0;
              return (
                <div key={g.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {idx + 1}. {g.groupName}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      {g.points > 0 ? `+${g.points}` : g.points}đ
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Link>

        {/* Hoạt động gần đây */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Hoạt động gần đây
            </h2>
            {latestDuty && (
              <Link href="/game-duties" className="text-[11px] font-semibold text-rose-500">
                🎮 {latestDuty.gameName}
              </Link>
            )}
          </div>

          {recentActs.length === 0 ? (
            <Link
              href="/students"
              className="block px-4 py-8 text-center text-xs text-slate-400 transition hover:bg-slate-50"
            >
              Chưa có hoạt động nào trong {weekLabel}. Bấm để bắt đầu chấm điểm.
            </Link>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActs.map((act) => {
                const name = act.targetUser?.fullName ?? "Học sinh";
                return (
                  <Link
                    key={act.id}
                    href="/approvals"
                    className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50/70 active:bg-slate-100/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
                      <p className="truncate text-xs text-slate-500">{act.reason}</p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold tabular-nums ${
                        act.amount >= 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {act.amount > 0 ? `+${act.amount}` : act.amount}đ
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 5. GƯƠNG MẶT TUẦN (RESPONSIVE GRID, NO OVERFLOW) */}
      <div className="rounded-2xl border border-slate-200/75 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Gương mặt nổi bật
          </p>
          <Link href="/students" className="text-[11px] font-semibold text-rose-500 hover:underline">
            Xem tất cả →
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
          {top6Weekly.map((st, idx) => {
            const parts = st.fullName.trim().split(/\s+/);
            const shortName = parts.slice(-2).join(" ");
            const initial = parts[parts.length - 1]?.charAt(0) ?? "A";
            return (
              <Link
                key={st.id}
                href="/students"
                className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl p-2 transition hover:bg-slate-50 active:scale-95"
              >
                <div
                  className={`relative flex size-11 items-center justify-center rounded-full text-sm font-bold ${
                    idx === 0 && st.points > 0
                      ? "bg-rose-500 text-white ring-2 ring-rose-200"
                      : "bg-rose-50 text-rose-600"
                  }`}
                >
                  {initial}
                </div>
                <span className="w-full truncate text-center text-[11px] font-semibold text-slate-700">
                  {shortName}
                </span>
                <span className="text-[10px] font-medium tabular-nums text-slate-400">
                  {st.points > 0 ? `+${st.points}` : st.points}đ
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
