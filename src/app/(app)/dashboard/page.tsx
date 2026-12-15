import Link from "next/link";
import { redirect } from "next/navigation";
import {
  PlusCircle,
  Trophy,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import {
  GradeArtIcon,
  RankArtIcon,
  ApproveArtIcon,
  FlowerArtIcon,
  StatsArtIcon,
  GameArtIcon,
  ListArtIcon,
  AdminArtIcon,
} from "@/components/ui/lotus-icons";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";

export const dynamic = "force-dynamic";

const BAR_COLORS = [
  "bg-gradient-to-r from-pink-400 to-rose-400",
  "bg-gradient-to-r from-sky-400 to-sky-500",
  "bg-gradient-to-r from-amber-300 to-amber-400",
  "bg-gradient-to-r from-pink-300 to-sky-300",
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

  const utilities = [
    { href: "/students", label: "Chấm điểm", Icon: GradeArtIcon },
    { href: "/weekly-ranking", label: "Xếp hạng", Icon: RankArtIcon },
    { href: "/approvals", label: isTeacher ? `Duyệt (${pendingCount})` : "Lịch sử", Icon: ApproveArtIcon },
    { href: "/praise", label: "Vườn hoa", Icon: FlowerArtIcon },
    { href: "/stats", label: "Thống kê", Icon: StatsArtIcon },
    { href: "/game-duties", label: "Trò chơi", Icon: GameArtIcon },
    { href: "/my-space", label: "Cá nhân", Icon: ListArtIcon },
    ...(isTeacher ? [{ href: "/admin", label: "Quản trị", Icon: AdminArtIcon }] : []),
  ];

  return (
    <div className="anim-tab space-y-5">
      {/* HEADER GREETING (DESKTOP + MOBILE) */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full bg-pink-100/80 px-3 py-0.5 text-[11px] font-bold text-pink-600">
            {weekLabel} · Lớp {cls.name}
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
            Xin chào, {firstName}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            GVCN Cô Nguyễn Thị Lệ Thanh · {students.length} học sinh
          </p>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <Link
            href="/praise"
            className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200/80 bg-white px-4 py-2.5 text-xs font-semibold text-pink-600 shadow-2xs transition hover:bg-pink-50"
          >
            <Sparkles className="size-4" />
            Gửi lời khen
          </Link>
          <Link
            href="/students"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
          >
            <PlusCircle className="size-4" />
            Chấm điểm ngay
          </Link>
        </div>
      </div>

      {/* DUAL / TRIPLE SOFT PASTEL KPI CARDS (CAKE STYLE) */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-pink-200/80 bg-gradient-to-br from-pink-50/90 via-white to-amber-50/50 p-4 shadow-2xs">
          <p className="text-xs font-semibold text-pink-600/80">Điểm tuần lớp</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-pink-600 sm:text-3xl">
            {totalWeeklyPts > 0 ? `+${totalWeeklyPts}` : totalWeeklyPts}đ
          </p>
        </div>

        <Link
          href="/weekly-ranking"
          className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-white to-amber-50/40 p-4 shadow-2xs transition hover:border-sky-300"
        >
          <p className="text-xs font-semibold text-sky-600/85">Tổ dẫn đầu</p>
          <p className="mt-1 truncate text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {hasAnyGroupPoints ? (topGroup?.groupName ?? "Tổ 1") : "Chưa có"}
          </p>
        </Link>

        <Link
          href="/approvals"
          className="col-span-2 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/80 via-white to-pink-50/40 p-4 shadow-2xs transition hover:border-amber-300 md:col-span-1"
        >
          <p className="text-xs font-semibold text-amber-700/85">
            {isTeacher ? "Phiếu chờ duyệt" : "Hoạt động lớp"}
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 sm:text-3xl">
            {isTeacher ? `${pendingCount} phiếu` : `${transactions.length} lượt`}
          </p>
        </Link>
      </div>

      {/* DETAILED MULTI-COLOR SVG UTILITY GRID (4x2 MOBILE / 8x1 DESKTOP) */}
      <div className="soft-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Tiện ích lớp {cls.name}</h2>
          <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
            {weekLabel}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-x-2 gap-y-3.5 text-center md:grid-cols-8">
          {utilities.map((u) => {
            const Art = u.Icon;
            return (
              <Link
                key={u.href}
                href={u.href}
                className="group flex flex-col items-center gap-1.5 transition active:scale-95"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-white shadow-[0_2px_8px_rgba(244,114,182,0.12)] ring-1 ring-pink-100/80 transition-transform duration-150 group-hover:-translate-y-0.5">
                  <Art className="size-7" />
                </span>
                <span className="w-full truncate text-[11px] font-semibold text-slate-700">
                  {u.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 2-COLUMN BENTO: ĐUA TOP TỔ & BẢNG TIN THI ĐUA */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          href="/weekly-ranking"
          className="soft-card block p-5 transition hover:border-pink-300/70"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Trophy className="size-4 text-pink-500" />
              Xếp hạng 4 tổ
            </h2>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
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
                    <span className="font-semibold text-slate-800">
                      {idx + 1}. {g.groupName}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      {g.points > 0 ? `+${g.points}` : g.points}đ
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-pink-50">
                    <div
                      className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Link>

        <div className="soft-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-pink-100/70 px-5 py-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Bảng tin thi đua hôm nay
            </h2>
            <Link href="/approvals" className="flex items-center gap-0.5 text-xs font-semibold text-pink-600 hover:underline">
              Xem hết <ChevronRight className="size-3.5" />
            </Link>
          </div>

          {recentActs.length === 0 ? (
            <Link
              href="/students"
              className="flex flex-col items-center justify-center px-4 py-10 text-center transition hover:bg-pink-50/30"
            >
              <ApproveArtIcon className="mb-2 size-9" />
              <p className="text-xs font-semibold text-slate-700">
                Chưa có hoạt động nào trong {weekLabel}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Bấm để bắt đầu chấm điểm cho lớp
              </p>
            </Link>
          ) : (
            <div className="divide-y divide-pink-100/50">
              {recentActs.map((act) => {
                const name = act.targetUser?.fullName ?? "Học sinh";
                return (
                  <Link
                    key={act.id}
                    href="/approvals"
                    className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-pink-50/35"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ApproveArtIcon className="size-8 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-slate-900">{name}</p>
                        <p className="truncate text-xs text-slate-500">{act.reason}</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                        act.amount >= 0
                          ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70"
                          : "bg-rose-50 text-rose-600 ring-1 ring-rose-200/70"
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

      {/* LOTUS + SKY + BUTTER YELLOW CAMPAIGN BANNER */}
      <div className="lotus-banner flex flex-col justify-between gap-4 rounded-2xl p-5 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold">Tổng kết thi đua {weekLabel}</h3>
          <p className="mt-0.5 text-xs text-white/90">
            Theo dõi bảng xếp hạng Tổ &amp; Cá nhân và xuất báo cáo Excel nhanh chóng.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/weekly-ranking"
              className="inline-flex items-center gap-1 rounded-full bg-white/25 px-4 py-1.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/35"
            >
              Xem bảng xếp hạng <ChevronRight className="size-3.5" />
            </Link>
            {latestDuty && (
              <Link
                href="/game-duties"
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
              >
                Trò chơi: {latestDuty.gameName}
              </Link>
            )}
          </div>
        </div>
        <div className="hidden size-16 shrink-0 items-center justify-center rounded-2xl bg-white/25 backdrop-blur-xs sm:flex">
          <RankArtIcon className="size-10" />
        </div>
      </div>

      {/* GƯƠNG MẶT NỔI BẬT */}
      <div className="soft-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Gương mặt nổi bật
          </p>
          <Link href="/students" className="text-xs font-semibold text-pink-600 hover:underline">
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
                className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl p-2 transition hover:bg-pink-50/50 active:scale-95"
              >
                <div
                  className={`relative flex size-11 items-center justify-center rounded-full text-sm font-bold ${
                    idx === 0 && st.points > 0
                      ? "bg-gradient-to-br from-pink-400 to-rose-400 text-white ring-4 ring-pink-100"
                      : idx % 2 === 0
                        ? "bg-pink-100/80 text-pink-700"
                        : "bg-sky-100/80 text-sky-700"
                  }`}
                >
                  {initial}
                </div>
                <span className="w-full truncate text-center text-[11px] font-semibold text-slate-700">
                  {shortName}
                </span>
                <span className="text-[10px] font-semibold tabular-nums text-amber-700">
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
