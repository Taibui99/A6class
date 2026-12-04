import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current";
import { prisma } from "@/lib/prisma";
import { WeeklyRankingClient } from "./weekly-ranking-client";

export const dynamic = "force-dynamic";

export default async function WeeklyRankingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const membership = await prisma.classMembership.findFirst({
    where: { userId: user.id },
    select: { classId: true, class: { select: { name: true } } },
  });
  const cls =
    membership?.classId
      ? { id: membership.classId, name: membership.class.name }
      : await prisma.class.findFirst({ select: { id: true, name: true } });

  if (!cls) {
    return (
      <div className="rounded-3xl border border-rose-100 bg-white p-8 text-center text-sm text-slate-500">
        Chưa có dữ liệu lớp học.
      </div>
    );
  }

  const [teams, members, periods, transactions] = await Promise.all([
    prisma.team.findMany({
      where: { classId: cls.id },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.classMembership.findMany({
      where: {
        classId: cls.id,
        role: { not: "TEACHER" },
        user: { role: { notIn: ["TEACHER", "ADMIN"] } },
      },
      select: {
        role: true,
        teamId: true,
        user: { select: { id: true, fullName: true } },
        team: { select: { name: true } },
      },
    }),
    prisma.competitionPeriod.findMany({
      where: { classId: cls.id },
      orderBy: { startDate: "desc" },
      select: { id: true, name: true, startDate: true, endDate: true, isActive: true },
    }),
    prisma.pointTransaction.findMany({
      where: { classId: cls.id, targetUserId: { not: null }, approvalStatus: "APPROVED" },
      select: { targetUserId: true, amount: true, periodId: true, createdAt: true },
    }),
  ]);

  const students = members.map((m) => ({
    id: m.user.id,
    fullName: m.user.fullName,
    teamId: m.teamId,
    teamName: m.team?.name ?? "Chưa phân tổ",
    role: m.role,
  }));

  return (
    <WeeklyRankingClient
      className={cls.name}
      teams={teams}
      students={students}
      periods={periods.map((p) => ({
        id: p.id,
        name: p.name,
        isActive: p.isActive,
      }))}
      transactions={transactions.map((t) => ({
        targetUserId: t.targetUserId!,
        amount: t.amount,
        periodId: t.periodId,
      }))}
    />
  );
}
