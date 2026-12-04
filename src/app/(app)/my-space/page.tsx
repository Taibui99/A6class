import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { MySpaceClient } from "./my-space-client";

export const dynamic = "force-dynamic";

export default async function MySpacePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const cls = await prisma.class.findFirst();
  const membership = cls
    ? await prisma.classMembership.findFirst({
        where: { classId: cls.id, userId: user.id },
        include: { team: { select: { name: true } } },
      })
    : null;

  const [myLogs, allStudentPoints] = await Promise.all([
    cls
      ? prisma.pointTransaction.findMany({
          where: { classId: cls.id, targetUserId: user.id },
          orderBy: { createdAt: "desc" },
          take: 30,
          include: { giver: { select: { fullName: true } } },
        })
      : Promise.resolve([]),
    cls
      ? prisma.pointTransaction.groupBy({
          by: ["targetUserId"],
          where: {
            classId: cls.id,
            approvalStatus: "APPROVED",
            targetUser: { role: "STUDENT" },
          },
          _sum: { amount: true },
        })
      : Promise.resolve([]),
  ]);

  const approvedPoints = myLogs
    .filter((l) => l.approvalStatus === "APPROVED")
    .reduce((acc, l) => acc + l.amount, 0);

  const sorted = [...allStudentPoints]
    .filter((p) => p.targetUserId)
    .sort((a, b) => (b._sum.amount ?? 0) - (a._sum.amount ?? 0));
  const rankIndex = sorted.findIndex((p) => p.targetUserId === user.id);

  return (
    <MySpaceClient
      fullName={user.fullName}
      role={user.role}
      teamName={membership?.team?.name ?? (user.role === "STUDENT" ? "Chưa phân tổ" : "GVCN")}
      totalPoints={approvedPoints}
      rank={rankIndex >= 0 ? rankIndex + 1 : null}
      logs={myLogs.map((l) => ({
        id: l.id,
        amount: l.amount,
        reason: l.reason,
        note: l.note,
        approvalStatus: l.approvalStatus,
        giverName: l.giver.fullName,
        createdAt: l.createdAt.toISOString(),
      }))}
    />
  );
}
