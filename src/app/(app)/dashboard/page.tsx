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
    { href: "/students", label: "Chấm điểm", short: "Chấm", icon: PlusCircle, accent: true },
    { href: "/praise", label: "Khen bạn", short: "Khen", icon: Sparkles },
    { href: "/approvals", label: isTeacher ? `Duyệt (${pendingCount})` : "Lịch sử", short: isTeacher ? `Duyệt` : "Lịch sử", icon: ClipboardCheck, badge: isTeacher && pendingCount > 0 ? pendingCount : undefined },
    { href: "/game-duties", label: "Minigame", short: "Game", icon: Gamepad2 },
    { href: "/stats", label: "Thống kê", short: "Thống kê", icon: BarChart3 },
    ...(isTeacher ? [{ href: "/admin", label: "Quản trị", short: "Quản trị", icon: Settings }] : []),
  ];

  return (
    <div className="space-y-6">
      {/* =========================================================
          MOBILE-ONLY NATIVE APP EXPERIENCE (< md)
          ========================================================= */}
      <div className="space-y-5 md:hidden">
        {/* Greeting */}
        <div className="flex items-end justify-between px-0.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-rose-500">
              {weekLabel} · Lớp {cls.name}
            </p>
            <h1 className="mt-0.5 text-[22px] font-bold tracking-tight text-zinc-900">
              Chào {firstName} 👋
            </h1>
          </div>
          <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-600 ring-1 ring-rose-200/60">
            {students.length} HS
          </span>
        </div>

        {/* Soft Rose Silk Wallet Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500 via-rose-400 to-pink-400 p-5 text-white shadow-[0_12px_32px_-8px_rgba(244,63,94,0.35)]">
          <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-white/15 blur-2xl" />
          <div className="relative flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-rose-100">Tổng điểm thi đua</p>
              <p className="mt-0.5 text-3xl font-bold tabular-nums tracking-tight">
                {totalWeeklyPts > 0 ? `+${totalWeeklyPts}` : totalWeeklyPts}đ
              </p>
            </div>
            <Link
              href="/students"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-rose-600 shadow-xs transition active:scale-95"
            >
              <PlusCircle className="size-4" />
              Chấm điểm
            </Link>
          </div>

          <div className="relative mt-4 grid grid-cols-2 gap-2.5 border-t border-white/20 pt-3.5">
            <div>
              <p className="text-[10px] font-medium text-rose-100">Tổ dẫn đầu</p>
              <p className="mt-0.5 truncate text-sm font-bold">
                {hasAnyGroupPoints ? (topGroup?.groupName ?? "Tổ 1") : "Chưa có"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium text-rose-100">
                {isTeacher ? "Phiếu chờ duyệt" : "Hoạt động lớp"}
              </p>
              <p className="mt-0.5 text-sm font-bold tabular-nums">
                {isTeacher ? `${pendingCount} phiếu` : `${transactions.length} lượt`}
              </p>
            </div>
          </div>
        </div>

        {/* App-style Icon Tile Grid (No horizontal overflow) */}
        <div className="grid grid-cols-4 gap-2.5">
          {quickActions.slice(0, 4).map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.href}
                href={act.href}
                className="relative flex flex-col items-center gap-1.5 rounded-2xl border border-zinc-200/70 bg-white p-3 text-center shadow-[0_2px_8px_rgba(24,24,27,0.03)] transition active:scale-95"
              >
                {act.badge ? (
                  <span className="absolute right-2 top-2 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                    {act.badge}
                  </span>
                ) : null}
                <span
                  className={`flex size-10 items-center justify-center rounded-2xl ${
                    act.accent ? "bg-rose-500 text-white" : "bg-rose-50 text-rose-500"
                  }`}
                >
                  <Icon className="size-5" />
                </span>
                <span className="w-full truncate text-[11px] font-semibold text-zinc-700">
                  {act.short}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* =========================================================
          DESKTOP EDITORIAL HEADER & 3-CARD METRIC ROW (md+)
          ========================================================= */}
      <div className="hidden space-y-5 md:block">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-rose-500">
              {weekLabel} · Lớp {cls.name}
            </p>
            <h1 className="mt-1 text-[28px] font-bold tracking-tight text-zinc-900">
              Xin chào, {firstName}
            </h1>
            <p className="mt-0.5 text-[13px] text-zinc-500">
              GVCN Cô Nguyễn Thị Lệ Thanh · {students.length} học sinh
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/praise"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/80 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 shadow-2xs transition hover:bg-zinc-50"
            >
              <Sparkles className="size-4 text-rose-500" />
              Gửi lời khen
            </Link>
            <Link
              href="/students"
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(244,63,94,0.28)] transition hover:bg-rose-600"
            >
              <PlusCircle className="size-4" />
              Chấm điểm ngay
            </Link>
          </div>
        </div>

        {/* 3-Card Refined KPI Row */}
        <div className="grid grid-cols-3 gap-4">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-500 via-rose-400 to-pink-400 p-5 text-white shadow-[0_10px_28px_-8px_rgba(244,63,94,0.32)]">
            <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-white/15 blur-xl" />
            <p className="text-xs font-medium text-rose-100">Tổng điểm tuần</p>
            <p className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight">
              {totalWeeklyPts > 0 ? `+${totalWeeklyPts}` : totalWeeklyPts}đ
            </p>
            <p className="mt-1 text-[11px] text-rose-100/90">Cộng dồn toàn lớp</p>
          </div>

          <Link
            href="/weekly-ranking"
            className="rounded-2xl border border-zinc-200/75 bg-white p-5 shadow-[0_2px_10px_rgba(24,24,27,0.03)] transition hover:border-rose-200"
          >
            <p className="text-xs font-medium text-zinc-500">Tổ dẫn đầu</p>
            <p className="mt-1.5 truncate text-3xl font-bold tracking-tight text-zinc-900">
              {hasAnyGroupPoints ? (topGroup?.groupName ?? "Tổ 1") : "Chưa có"}
            </p>
            <p className="mt-1 text-[11px] font-medium text-rose-500">Xem bảng xếp hạng →</p>
          </Link>

          <Link
            href="/approvals"
            className="rounded-2xl border border-zinc-200/75 bg-white p-5 shadow-[0_2px_10px_rgba(24,24,27,0.03)] transition hover:border-rose-200"
          >
            <p className="text-xs font-medium text-zinc-500">
              {isTeacher ? "Phiếu chờ duyệt" : "Hoạt động lớp"}
            </p>
            <p className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight text-zinc-900">
              {isTeacher ? pendingCount : transactions.length}
            </p>
            <p className="mt-1 text-[11px] font-medium text-zinc-400">
              {isTeacher ? "Nhấn để duyệt nhanh →" : "Tổng lượt đã ghi nhận"}
            </p>
          </Link>
        </div>
      </div>

      {/* =========================================================
          SHARED 2-COLUMN BENTO (CLEAN LISTS)
          ========================================================= */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Đua Top Tổ */}
        <Link
          href="/weekly-ranking"
          className="block rounded-2xl border border-zinc-200/75 bg-white p-5 shadow-[0_2px_10px_rgba(24,24,27,0.03)] transition hover:border-rose-200/80 active:scale-[0.99]"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
              <Trophy className="size-3.5 text-rose-500" />
              Xếp hạng 4 tổ
            </h2>
            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600">
              {weekLabel}
            </span>
          </div>
          <div className="space-y-3.5">
            {groupRanking.map((g, idx) => {
              const pct =
                g.points > 0
                  ? Math.max(4, Math.round((g.points / maxGroupPts) * 100))
                  : 0;
              return (
                <div key={g.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-800">
                      {idx + 1}. {g.groupName}
                    </span>
                    <span className="font-bold tabular-nums text-zinc-900">
                      {g.points > 0 ? `+${g.points}` : g.points}đ
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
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
        <div className="overflow-hidden rounded-2xl border border-zinc-200/75 bg-white shadow-[0_2px_10px_rgba(24,24,27,0.03)]">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Hoạt động gần đây
            </h2>
            {latestDuty && (
              <Link href="/game-duties" className="text-[11px] font-semibold text-rose-500 hover:underline">
                🎮 {latestDuty.gameName}
              </Link>
            )}
          </div>

          {recentActs.length === 0 ? (
            <Link
              href="/students"
              className="flex flex-col items-center justify-center px-4 py-10 text-center transition hover:bg-zinc-50/70"
            >
              <span className="mb-2 flex size-10 items-center justify-center rounded-2xl bg-rose-50 text-lg">
                ✨
              </span>
              <p className="text-xs font-semibold text-zinc-700">
                Chưa có hoạt động nào trong {weekLabel}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                Bấm để bắt đầu chấm điểm cho lớp
              </p>
            </Link>
          ) : (
            <div className="divide-y divide-zinc-100">
              {recentActs.map((act) => {
                const name = act.targetUser?.fullName ?? "Học sinh";
                return (
                  <Link
                    key={act.id}
                    href="/approvals"
                    className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-zinc-50/80"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-zinc-900">{name}</p>
                      <p className="truncate text-xs text-zinc-500">{act.reason}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums ${
                        act.amount >= 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-600"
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

      {/* =========================================================
          GƯƠNG MẶT NỔI BẬT (CLEAN HONOR STRIP)
          ========================================================= */}
      <div className="rounded-2xl border border-zinc-200/75 bg-white p-5 shadow-[0_2px_10px_rgba(24,24,27,0.03)]">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Gương mặt nổi bật
          </p>
          <Link href="/students" className="text-[11px] font-semibold text-rose-500 hover:underline">
            Danh sách lớp →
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
                className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl p-2 transition hover:bg-zinc-50 active:scale-95"
              >
                <div
                  className={`relative flex size-11 items-center justify-center rounded-full text-sm font-bold ${
                    idx === 0 && st.points > 0
                      ? "bg-rose-500 text-white ring-4 ring-rose-100"
                      : "bg-rose-50 text-rose-600"
                  }`}
                >
                  {initial}
                </div>
                <span className="w-full truncate text-center text-[11px] font-semibold text-zinc-700">
                  {shortName}
                </span>
                <span className="text-[10px] font-medium tabular-nums text-zinc-400">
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
