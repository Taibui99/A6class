import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { ensureActivePeriod } from "@/lib/competition/service";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status"); // PENDING | APPROVED | REJECTED
  const targetUserId = searchParams.get("userId");

  const cls = await prisma.class.findFirst();
  if (!cls) {
    return NextResponse.json({ activities: [] });
  }

  const where: Record<string, unknown> = { classId: cls.id };
  if (status) where.approvalStatus = status;
  if (targetUserId) where.targetUserId = targetUserId;

  const rows = await prisma.pointTransaction.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      targetUser: { select: { id: true, fullName: true } },
      targetTeam: { select: { id: true, name: true } },
      giver: { select: { id: true, fullName: true, role: true } },
      period: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({
    activities: rows.map((r) => ({
      id: r.id,
      amount: r.amount,
      reason: r.reason,
      note: r.note,
      category: r.category,
      approvalStatus: r.approvalStatus,
      createdAt: r.createdAt.toISOString(),
      targetUserId: r.targetUserId,
      targetName: r.targetUser?.fullName ?? "Cả lớp",
      teamName: r.targetTeam?.name ?? "",
      giverName: r.giver.fullName,
      periodName: r.period?.name ?? "",
    })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const isTeacher = user.role === "TEACHER" || user.role === "ADMIN";
  const body = await req.json();
  const rawIds: string[] = Array.isArray(body.targetUserIds)
    ? body.targetUserIds.map((v: unknown) => String(v).trim()).filter(Boolean)
    : body.targetUserId
      ? [String(body.targetUserId).trim()]
      : [];
  const targetUserIds = [...new Set(rawIds)];
  const reason = String(body.reason ?? "").trim();
  const note = body.note ? String(body.note).trim() : null;
  const amount = Number(body.amount ?? 0);
  const category = String(body.category ?? (amount >= 0 ? "POSITIVE" : "NEGATIVE"));

  if (targetUserIds.length === 0 || !reason || !Number.isFinite(amount) || amount === 0) {
    return NextResponse.json(
      { error: "Vui lòng chọn ít nhất 1 học sinh, lý do và số điểm khác 0." },
      { status: 400 }
    );
  }

  const cls = await prisma.class.findFirst();
  if (!cls) {
    return NextResponse.json({ error: "Không tìm thấy lớp học." }, { status: 404 });
  }

  const membership = await prisma.classMembership.findFirst({
    where: { classId: cls.id, userId: user.id },
  });
  const isOfficer = Boolean(membership?.role && membership.role !== "STUDENT");

  if (!isTeacher && !isOfficer && category !== "PRAISE") {
    return NextResponse.json(
      { error: "Chỉ GVCN hoặc Cán sự lớp mới có quyền ghi nhận điểm." },
      { status: 403 }
    );
  }

  const isTeamLeader =
    membership?.role === "TEAM_LEADER" || membership?.role === "TEAM_VICE_LEADER";

  const targetMemberships = await prisma.classMembership.findMany({
    where: { classId: cls.id, userId: { in: targetUserIds } },
  });
  const teamByTarget = new Map(targetMemberships.map((m) => [m.userId, m.teamId ?? null]));

  if (!isTeacher && category !== "PRAISE") {
    if (targetUserIds.includes(user.id)) {
      return NextResponse.json(
        { error: "Không thể tự chấm điểm cho chính mình." },
        { status: 403 }
      );
    }
    if (
      isTeamLeader &&
      targetUserIds.some((id) => teamByTarget.get(id) !== membership?.teamId)
    ) {
      return NextResponse.json(
        { error: "Tổ trưởng chỉ được chấm điểm cho thành viên trong tổ mình." },
        { status: 403 }
      );
    }
  }

  const activePeriod = await ensureActivePeriod(cls.id);

  const approvalStatus = isTeacher ? "APPROVED" : "PENDING";

  const created = await prisma.pointTransaction.createMany({
    data: targetUserIds.map((targetId) => ({
      classId: cls.id,
      targetUserId: targetId,
      targetTeamId: teamByTarget.get(targetId) ?? null,
      giverId: user.id,
      periodId: activePeriod?.id ?? null,
      amount: Math.trunc(amount),
      count: 1,
      reason,
      category,
      note,
      approvalStatus,
      evidenceUrls: [],
    })),
  });

  // Auto-publish a Vườn Hoa honor post when a teacher directly records a positive achievement
  if (isTeacher && Math.trunc(amount) > 0 && targetUserIds.length > 0) {
    try {
      const honoredUsers = await prisma.user.findMany({
        where: { id: { in: targetUserIds } },
        select: { fullName: true },
      });
      await prisma.post.createMany({
        data: honoredUsers.map((u) => ({
          classId: cls.id,
          authorId: user.id,
          content: `[VINH DANH] 🌟 Chúc mừng ${u.fullName} vừa đạt thành tích tốt: "${reason}"! Cả lớp 12A6 cùng thả tim chúc mừng nhé! 🎉`,
          imageUrls: [],
          isPinned: false,
        })),
      });
    } catch {
      // Never block point recording if honor post fails
    }
  }

  return NextResponse.json({
    ok: true,
    count: created.count,
    approvalStatus,
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  const isTeacher = user.role === "TEACHER" || user.role === "ADMIN";
  if (!isTeacher) {
    return NextResponse.json({ error: "Chỉ GVCN mới có quyền duyệt điểm." }, { status: 403 });
  }

  const body = await req.json();
  const id = String(body.id ?? "").trim();
  const action = String(body.action ?? "").trim(); // APPROVE | REJECT

  if (!id || !["APPROVE", "REJECT"].includes(action)) {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }

  const updated = await prisma.pointTransaction.update({
    where: { id },
    data: {
      approvalStatus: action === "APPROVE" ? "APPROVED" : "REJECTED",
    },
    include: {
      targetUser: { select: { id: true, fullName: true, avatarUrl: true } },
      targetTeam: { select: { name: true } },
    },
  });

  let celebration: {
    studentName: string;
    avatarUrl: string | null;
    reason: string;
    delta: number;
    previousPoints: number;
    afterPoints: number;
  } | null = null;

  if (action === "APPROVE") {
    let afterPoints = updated.amount;
    if (updated.targetUserId) {
      const agg = await prisma.pointTransaction.aggregate({
        where: {
          classId: updated.classId,
          targetUserId: updated.targetUserId,
          approvalStatus: "APPROVED",
        },
        _sum: { amount: true },
      });
      afterPoints = agg._sum.amount ?? updated.amount;
    }
    celebration = {
      studentName: updated.targetUser?.fullName ?? updated.targetTeam?.name ?? "Lớp 12A6",
      avatarUrl: updated.targetUser?.avatarUrl ?? null,
      reason: updated.reason,
      delta: updated.amount,
      previousPoints: afterPoints - updated.amount,
      afterPoints,
    };

    // Auto-publish a Vườn Hoa honor post when approving a positive achievement
    if (updated.amount > 0) {
      try {
        await prisma.post.create({
          data: {
            classId: updated.classId,
            authorId: user.id,
            content: `[VINH DANH] 🌟 Chúc mừng ${celebration.studentName} vừa đạt thành tích tốt: "${updated.reason}"! Cả lớp 12A6 cùng thả tim chúc mừng nhé! 🎉`,
            imageUrls: [],
            isPinned: false,
          },
        });
      } catch {
        // Never block approval if honor post fails
      }
    }
  }

  return NextResponse.json({
    ok: true,
    approvalStatus: updated.approvalStatus,
    celebration,
  });
}
