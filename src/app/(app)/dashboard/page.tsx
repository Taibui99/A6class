import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Trophy,
  Gamepad2,
  ChevronRight,
  Crown,
  Sparkles,
  History,
  BarChart3,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";

export const dynamic = "force-dynamic";

const PASTEL_AVATARS = [
  "bg-rose-100 text-rose-700",
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-800",
];

const BAR_COLORS = [
  "bg-gradient-to-r from-rose-500 to-pink-500",
  "bg-gradient-to-r from-blue-500 to-indigo-500",
  "bg-gradient-to-r from-emerald-500 to-teal-500",
  "bg-gradient-to-r from-amber-400 to-orange-500",
];

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const cls = await prisma.class.findFirst();
  if (!cls) {
    return (
      <div className="rounded-3xl border border-pink-200 bg-white p-8 text-center text-sm text-slate-500">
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

  // Tính điểm từng học sinh (chỉ tính học sinh)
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

  // Xếp hạng 4 tổ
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
  const maxGroupPts = Math.max(10, ...groupRanking.map((g) => Math.max(0, g.points)));
  const totalWeeklyPts = students.reduce((sum, s) => sum + s.points, 0);

  const recentPraises = transactions.filter(
    (t) => t.amount > 0 && t.targetUserId
  );
  const recentActs = transactions
    .filter((t) => t.targetUserId)
    .slice(0, 5);

  const weekLabel = activePeriod?.name ?? `Tuần ${latestDuty?.weekNumber ?? 1}`;

  return (
    <div className="space-y-4">
      {/* 1. CLEAN HERO CARD */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500 via-pink-500 to-rose-400 p-4 text-white shadow-sm sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-amber-200/25 blur-2xl" />
        <svg
          className="pointer-events-none absolute right-3 top-2 size-36 opacity-20 sm:size-44"
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
        >
          <path d="M90 15C75 28 72 48 85 60C98 48 102 28 90 15Z" fill="#FFF" />
          <path d="M108 42C90 42 78 54 80 70C95 72 108 58 108 42Z" fill="#FDE68A" />
          <circle cx="52" cy="40" r="10" fill="#FFF" />
          <circle cx="68" cy="52" r="10" fill="#FFF" />
          <circle cx="62" cy="70" r="10" fill="#FFF" />
          <circle cx="42" cy="68" r="10" fill="#FFF" />
          <circle cx="38" cy="49" r="10" fill="#FFF" />
          <circle cx="52" cy="56" r="7" fill="#FDE047" />
          <path d="M22 92C35 80 55 82 62 96C48 106 30 104 22 92Z" fill="#A7F3D0" />
        </svg>

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
              <span>
                🌸 {weekLabel} • {cls.schoolYear}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              Lớp {cls.name}
            </h1>
            <p className="mt-1 text-xs text-pink-50 sm:text-sm">
              GVCN: Cô Nguyễn Thị Lệ Thanh • &ldquo;Đoàn kết · Chăm ngoan · Sáng tạo&rdquo;
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="rounded-2xl bg-white/15 px-3.5 py-2 backdrop-blur-md">
              <div className="text-[10px] font-bold uppercase text-rose-100">Điểm lớp</div>
              <div className="text-base font-black">
                {totalWeeklyPts > 0 ? `+${totalWeeklyPts}` : totalWeeklyPts}đ
              </div>
            </div>

            <Link
              href="/weekly-ranking"
              className="rounded-2xl bg-white/15 px-3.5 py-2 text-left backdrop-blur-md transition hover:bg-white/25"
            >
              <div className="text-[10px] font-bold uppercase text-amber-200">Tổ dẫn đầu</div>
              <div className="text-sm font-extrabold">{topGroup?.groupName ?? "Tổ 1"}</div>
            </Link>

            {isTeacher ? (
              <Link
                href="/students"
                className="rounded-2xl bg-white px-3.5 py-2.5 text-xs font-extrabold text-rose-600 shadow-xs transition hover:bg-rose-50"
              >
                Chấm điểm HS →
              </Link>
            ) : (
              <Link
                href="/my-space"
                className="rounded-2xl bg-white px-3.5 py-2.5 text-xs font-extrabold text-rose-600 shadow-xs transition hover:bg-rose-50"
              >
                Góc của tôi →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 2. HORIZONTAL STORY AVATAR STRIP — GƯƠNG MẶT TUẦN */}
      <div className="rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
            <Sparkles className="size-4 text-rose-500" />
            <span>Gương Mặt Nổi Bật {weekLabel}</span>
          </span>
          <Link
            href="/students"
            className="flex items-center text-xs font-bold text-rose-600 hover:underline"
          >
            <span>Cả lớp ({students.length})</span>
            <ChevronRight className="size-4" />
          </Link>
        </div>

        <div className="flex items-center gap-3.5 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {top6Weekly.map((st, idx) => (
            <Link
              key={st.id}
              href="/students"
              className="group flex w-16 shrink-0 flex-col items-center gap-1.5"
            >
              <div
                className={`relative rounded-full p-[2.5px] ${
                  idx === 0
                    ? "bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-500"
                    : "bg-gradient-to-tr from-rose-300 to-pink-400"
                }`}
              >
                <div className="flex size-12 items-center justify-center rounded-full bg-white text-sm font-black text-rose-600 transition group-hover:scale-95">
                  {st.fullName.trim().split(" ").pop()?.charAt(0) ?? "A"}
                </div>
                <span className="absolute -bottom-1 -right-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-900 shadow-xs">
                  {idx === 0 ? "👑" : `#${idx + 1}`}
                </span>
              </div>
              <span className="w-full truncate text-center text-[11px] font-bold text-slate-700">
                {st.fullName.trim().split(" ").slice(-1)[0]}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* 3. ASYMMETRIC REAL-CONTENT BENTO */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {/* Vườn Hoa Việc Tốt */}
        <Link
          href="/praise"
          className="flex flex-col justify-between gap-2.5 rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-50 via-pink-50 to-amber-50 p-4 text-left shadow-2xs transition hover:shadow-md"
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-xs font-black uppercase text-rose-600">
              🌸 Vườn Hoa Việc Tốt
            </span>
            <span className="rounded-full border border-rose-200 bg-white px-2 py-0.5 text-[10px] font-black text-rose-600">
              {recentPraises.length} hoa
            </span>
          </div>
          {recentPraises[0] ? (
            <div>
              <div className="truncate text-sm font-extrabold text-slate-900">
                {recentPraises[0].targetUser?.fullName ?? "Học sinh 12A6"}
              </div>
              <div className="truncate text-xs text-slate-600">
                &ldquo;{recentPraises[0].reason}&rdquo; (+{recentPraises[0].amount}đ)
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              Bấm để xem bảng tuyên dương &amp; gửi lời khen bạn bè
            </div>
          )}
        </Link>

        {/* Trò chơi tuần */}
        <Link
          href="/game-duties"
          className="flex flex-col justify-between gap-2.5 rounded-3xl border border-purple-200/80 bg-gradient-to-br from-purple-50 to-indigo-50 p-4 text-left shadow-2xs transition hover:shadow-md"
        >
          <div className="flex w-full items-center justify-between">
            <span className="flex items-center gap-1 text-xs font-black uppercase text-purple-700">
              <Gamepad2 className="size-3.5" />
              <span>Trò Chơi &amp; Minigame</span>
            </span>
            <ChevronRight className="size-4 text-purple-400" />
          </div>
          {latestDuty ? (
            <div>
              <div className="truncate text-sm font-extrabold text-slate-900">
                {latestDuty.gameName}
              </div>
              <div className="truncate text-xs text-purple-700">
                Phụ trách: {latestDuty.assignedNames}
              </div>
            </div>
          ) : (
            <div className="text-xs text-purple-700/80">
              Xem lịch trực trò chơi &amp; chơi Nhanh như chớp, 20/10
            </div>
          )}
        </Link>

        {/* Duyệt nhanh / Thống kê */}
        <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-1">
          <Link
            href="/approvals"
            className="flex flex-col justify-between rounded-3xl border border-rose-100 bg-white p-4 text-left shadow-2xs transition hover:border-rose-300"
          >
            <History className="size-5 text-emerald-600" />
            <div className="mt-2">
              <div className="text-sm font-black text-slate-900">
                {isTeacher ? `${pendingCount} chờ duyệt` : `${transactions.length} ghi nhận`}
              </div>
              <div className="text-[11px] text-slate-500">
                {isTeacher ? "Duyệt & Lịch sử" : "Lịch sử lớp"}
              </div>
            </div>
          </Link>

          <Link
            href="/stats"
            className="flex flex-col justify-between rounded-3xl border border-rose-100 bg-white p-4 text-left shadow-2xs transition hover:border-rose-300"
          >
            <BarChart3 className="size-5 text-indigo-600" />
            <div className="mt-2">
              <div className="text-sm font-black text-slate-900">
                {students.length} học sinh
              </div>
              <div className="text-[11px] text-slate-500">Xem thống kê</div>
            </div>
          </Link>
        </div>
      </div>

      {/* 4. GROUP RANKING & RECENT FEED */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Crown className="size-4 text-amber-500" />
              <span>Đua Top Tổ {weekLabel}</span>
            </h2>
            <Link
              href="/weekly-ranking"
              className="flex items-center text-xs font-bold text-rose-600 hover:underline"
            >
              <span>Bảng đấu</span>
              <ChevronRight className="size-4" />
            </Link>
          </div>
          <div className="space-y-3.5 p-4">
            {groupRanking.map((g, idx) => {
              const pct = Math.max(
                8,
                Math.round((Math.max(0, g.points) / maxGroupPts) * 100)
              );
              return (
                <Link
                  key={g.id}
                  href="/weekly-ranking"
                  className="block space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      {idx === 0 ? "👑 " : `#${idx + 1} `}
                      {g.groupName}{" "}
                      <span className="font-normal text-slate-400">({g.count} em)</span>
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {g.points > 0 ? `+${g.points}` : g.points}đ
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-rose-50">
                    <div
                      className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Trophy className="size-4 text-rose-500" />
              <span>Hoạt động gần đây</span>
            </h2>
            <Link
              href="/approvals"
              className="flex items-center text-xs font-bold text-rose-600 hover:underline"
            >
              <span>Tất cả</span>
              <ChevronRight className="size-4" />
            </Link>
          </div>

          {recentActs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Chưa có ghi nhận nào. Bấm vào{" "}
              <Link href="/students" className="font-bold text-rose-600 underline">
                Học sinh &amp; Chấm điểm
              </Link>{" "}
              để bắt đầu!
            </div>
          ) : (
            <div className="divide-y divide-rose-50">
              {recentActs.map((act, idx) => {
                const name = act.targetUser?.fullName ?? "Học sinh";
                return (
                  <Link
                    key={act.id}
                    href="/approvals"
                    className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-rose-50/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          PASTEL_AVATARS[idx % PASTEL_AVATARS.length]
                        }`}
                      >
                        {name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                          {name}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {act.reason} •{" "}
                          {new Date(act.createdAt).toLocaleDateString("vi-VN")}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                        act.amount >= 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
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
    </div>
  );
}
