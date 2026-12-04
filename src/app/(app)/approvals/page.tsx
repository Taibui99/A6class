import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { ApprovalsClient } from "./approvals-client";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const cls = await prisma.class.findFirst();
  const rows = cls
    ? await prisma.pointTransaction.findMany({
        where: { classId: cls.id },
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          targetUser: { select: { fullName: true } },
          targetTeam: { select: { name: true } },
          giver: { select: { fullName: true } },
        },
      })
    : [];

  const isTeacher = user.role === "TEACHER" || user.role === "ADMIN";

  return (
    <ApprovalsClient
      isTeacher={isTeacher}
      myUserId={user.id}
      items={rows.map((r) => ({
        id: r.id,
        amount: r.amount,
        reason: r.reason,
        note: r.note,
        approvalStatus: r.approvalStatus,
        targetName: r.targetUser?.fullName ?? "Cả lớp",
        teamName: r.targetTeam?.name ?? "",
        giverId: r.giverId,
        giverName: r.giver.fullName,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}
