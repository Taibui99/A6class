import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";
import { GameDutiesClient } from "./game-duties-client";

export default async function GameDutiesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const membership = await prisma.classMembership.findFirst({
    where: { userId: user.id },
    select: { classId: true },
  });
  const classId =
    membership?.classId ?? (await prisma.class.findFirst({ select: { id: true } }))?.id;

  const [duties, teams] = classId
    ? await Promise.all([
        prisma.weeklyGameDuty.findMany({
          where: { classId },
          orderBy: [{ weekNumber: "asc" }, { createdAt: "desc" }],
        }),
        prisma.team.findMany({
          where: { classId },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        }),
      ])
    : [[], []];

  return (
    <GameDutiesClient
      initialDuties={duties.map((d) => ({
        id: d.id,
        weekNumber: d.weekNumber,
        weekLabel: d.weekLabel,
        assignedNames: d.assignedNames,
        gameName: d.gameName,
        materials: d.materials ?? "",
        description: d.description ?? "",
        status: d.status,
      }))}
      teamNames={teams.map((t) => t.name)}
      isTeacher={isStaff(user.role)}
    />
  );
}
