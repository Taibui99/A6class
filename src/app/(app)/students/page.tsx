import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { StudentsClient } from "./students-client";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const cls = await prisma.class.findFirst();
  if (!cls) {
    return (
      <div className="rounded-3xl border border-pink-200 bg-white p-6 text-center text-sm text-slate-500">
        Chưa có dữ liệu lớp học.
      </div>
    );
  }

  const [teams, memberships, criteria, transactions] = await Promise.all([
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
      orderBy: { user: { fullName: "asc" } },
    }),
    prisma.criterion.findMany({
      where: { classId: cls.id, isActive: true },
      orderBy: [{ kind: "asc" }, { sortOrder: "asc" }],
      select: { id: true, label: true, kind: true, points: true },
    }),
    prisma.pointTransaction.findMany({
      where: { classId: cls.id, approvalStatus: "APPROVED" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        targetUserId: true,
        amount: true,
        reason: true,
        note: true,
        createdAt: true,
      },
    }),
  ]);

  const pointsByUser = new Map<string, number>();
  const logsByUser = new Map<
    string,
    Array<{ id: string; amount: number; reason: string; note: string | null; createdAt: string }>
  >();

  for (const tx of transactions) {
    if (!tx.targetUserId) continue;
    pointsByUser.set(tx.targetUserId, (pointsByUser.get(tx.targetUserId) ?? 0) + tx.amount);
    const arr = logsByUser.get(tx.targetUserId) ?? [];
    if (arr.length < 15) {
      arr.push({
        id: tx.id,
        amount: tx.amount,
        reason: tx.reason,
        note: tx.note,
        createdAt: tx.createdAt.toISOString(),
      });
      logsByUser.set(tx.targetUserId, arr);
    }
  }

  const myMembership = memberships.find((m) => m.userId === user.id);
  const isTeacher = user.role === "TEACHER" || user.role === "ADMIN";
  const isOfficer = Boolean(myMembership?.role && myMembership.role !== "STUDENT");
  const canRecord = isTeacher || isOfficer;

  const roleOrder = (pos: string) =>
    pos === "TEAM_LEADER" ? 0 : pos === "TEAM_VICE_LEADER" ? 1 : 2;

  const students = memberships
    .map((m) => ({
      id: m.user.id,
      fullName: m.user.fullName,
      teamId: m.teamId ?? "",
      teamName: m.team?.name ?? "Chưa phân tổ",
      position: m.role,
      points: pointsByUser.get(m.user.id) ?? 0,
      logs: logsByUser.get(m.user.id) ?? [],
    }))
    .sort(
      (a, b) =>
        a.teamName.localeCompare(b.teamName, "vi") ||
        roleOrder(a.position) - roleOrder(b.position) ||
        a.fullName.localeCompare(b.fullName, "vi")
    );

  return (
    <StudentsClient
      students={students}
      teams={teams}
      criteria={criteria}
      canRecord={canRecord}
      isTeacher={isTeacher}
      myUserId={user.id}
      myTeamId={myMembership?.teamId ?? ""}
      myRole={myMembership?.role ?? "STUDENT"}
    />
  );
}
