import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { MySpaceClient } from "./my-space-client";

export const dynamic = "force-dynamic";

export default async function MySpacePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [cls, profileRow] = await Promise.all([
    prisma.class.findFirst(),
    prisma.user.findUnique({
      where: { id: user.id },
      select: { avatarUrl: true, nickname: true, bio: true },
    }),
  ]);

  const membership = cls
    ? await prisma.classMembership.findFirst({
        where: { classId: cls.id, userId: user.id },
        include: { team: { select: { name: true } } },
      })
    : null;

  const [myLogs, allStudentPoints, myMomentsCount] = await Promise.all([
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
    cls
      ? prisma.post.count({
          where: { classId: cls.id, authorId: user.id },
        })
      : Promise.resolve(0),
  ]);

  const approvedPoints = myLogs
    .filter((l) => l.approvalStatus === "APPROVED")
    .reduce((acc, l) => acc + l.amount, 0);

  const sorted = [...allStudentPoints]
    .filter((p) => p.targetUserId && (p._sum.amount ?? 0) !== 0)
    .sort((a, b) => (b._sum.amount ?? 0) - (a._sum.amount ?? 0));
  const rankIndex = sorted.findIndex((p) => p.targetUserId === user.id);

  return (
    <MySpaceClient
      fullName={user.fullName}
      email={user.email}
      role={user.role}
      teamName={membership?.team?.name ?? (user.role === "STUDENT" ? "Chưa phân tổ" : "GVCN")}
      initialAvatarUrl={profileRow?.avatarUrl ?? null}
      initialNickname={profileRow?.nickname ?? ""}
      initialBio={profileRow?.bio ?? ""}
      totalPoints={approvedPoints}
      rank={rankIndex >= 0 ? rankIndex + 1 : null}
      momentsCount={myMomentsCount}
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
