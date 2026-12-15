import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { ensureActivePeriod } from "@/lib/competition/service";
import { currentWeekLabel } from "@/lib/competition/scoring";
import { AdminClient } from "./admin-client";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "ADMIN") redirect("/dashboard");

  const cls = await prisma.class.findFirst();
  const [teams, memberships, criteria, activePeriod, legacyDuties] = cls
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
        ensureActivePeriod(cls.id),
        prisma.weeklyGameDuty.findMany({
          where: { classId: cls.id },
          orderBy: [{ weekNumber: "asc" }, { createdAt: "desc" }],
        }),
      ])
    : [[], [], [], null, []];

  return (
    <AdminClient
      currentWeekName={activePeriod?.name ?? currentWeekLabel()}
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
      legacyDuties={legacyDuties.map((d) => ({
        id: d.id,
        weekNumber: d.weekNumber,
        weekLabel: d.weekLabel,
        assignedNames: d.assignedNames,
        gameName: d.gameName,
        materials: d.materials ?? "",
        description: d.description ?? "",
        status: d.status,
      }))}
    />
  );
}
