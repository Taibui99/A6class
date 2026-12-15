import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ROLE_LABEL: Record<string, string> = {
  TEACHER: "GVCN",
  ADMIN: "Quản trị",
  CLASS_MONITOR: "Lớp trưởng",
  CLASS_VICE_MONITOR: "Lớp phó",
  ACADEMIC_VICE_MONITOR: "Lớp phó học tập",
  ACTIVITY_VICE_MONITOR: "Lớp phó phong trào",
  LABOR_VICE_MONITOR: "Lớp phó lao động",
  TEAM_LEADER: "Tổ trưởng",
  TEAM_VICE_LEADER: "Tổ phó",
  STUDENT: "Học sinh",
};

export async function GET() {
  const cls = await prisma.class.findFirst({ select: { id: true, name: true } });
  if (!cls) return NextResponse.json({ className: "12A6", roster: [] });

  const memberships = await prisma.classMembership.findMany({
    where: { classId: cls.id },
    select: {
      role: true,
      user: { select: { id: true, fullName: true, role: true, status: true, lastLoginAt: true } },
      team: { select: { name: true } },
    },
  });

  const roster = memberships
    .filter((m) => m.user.status === "ACTIVE")
    .map((m) => {
      const isTeacher = m.user.role === "TEACHER" || m.user.role === "ADMIN" || m.role === "TEACHER";
      return {
        id: m.user.id,
        fullName: m.user.fullName,
        teamName: m.user.role === "ADMIN" ? "Quản trị" : isTeacher ? "Giáo viên" : (m.team?.name ?? "Lớp"),
        roleLabel: m.user.role === "ADMIN" ? "ADMIN" : isTeacher ? "GVCN" : (ROLE_LABEL[m.role] ?? "Học sinh"),
        isTeacher,
        hasLoggedIn: Boolean(m.user.lastLoginAt),
      };
    })
    .sort((a, b) => {
      if (a.isTeacher !== b.isTeacher) return a.isTeacher ? -1 : 1;
      return a.teamName.localeCompare(b.teamName, "vi") || a.fullName.localeCompare(b.fullName, "vi");
    });

  return NextResponse.json({ className: cls.name, roster });
}
