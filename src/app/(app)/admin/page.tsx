import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { AdminClient } from "./admin-client";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "ADMIN") redirect("/dashboard");

  const cls = await prisma.class.findFirst();
  const [teams, memberships, criteria, activePeriod] = cls
    ? await Promise.all([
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
            user: { select: { id: true, fullName: true, lastLoginAt: true } },
            team: { select: { id: true, name: true } },
          },
          orderBy: { user: { fullName: "asc" } },
        }),
        prisma.criterion.findMany({
          where: { classId: cls.id },
          orderBy: [{ kind: "asc" }, { sortOrder: "asc" }],
          select: { id: true, label: true, kind: true, points: true, isActive: true },
        }),
        prisma.competitionPeriod.findFirst({
          where: { classId: cls.id, isActive: true },
          orderBy: { startDate: "desc" },
          select: { name: true },
        }),
      ])
    : [[], [], [], null];

  return (
    <AdminClient
      currentWeekName={activePeriod?.name ?? "Tuần 13"}
      teams={teams}
      students={memberships.map((m) => ({
        membershipId: m.id,
        userId: m.user.id,
        fullName: m.user.fullName,
        teamId: m.teamId ?? "",
        teamName: m.team?.name ?? "Chưa phân tổ",
        position: m.role,
        hasLoggedIn: Boolean(m.user.lastLoginAt),
      }))}
      criteria={criteria}
    />
  );
}
