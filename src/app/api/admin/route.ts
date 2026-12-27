import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { ALL_CRITERIA } from "@/lib/competition/config";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Chỉ GVCN mới có quyền quản trị." }, { status: 403 });
  }

  const body = await req.json();
  const action = String(body.action ?? "").trim();

  if (action === "RESET_PASSWORD") {
    const targetUserId = String(body.targetUserId ?? "").trim();
    if (!targetUserId) {
      return NextResponse.json({ error: "Thiếu ID học sinh." }, { status: 400 });
    }
    await prisma.user.update({
      where: { id: targetUserId },
      data: { passwordHash: null, mustChangePassword: true, lastLoginAt: null },
    });
    return NextResponse.json({ ok: true, message: "Đã đặt lại mật khẩu học sinh." });
  }

  if (action === "RESET_ALL_STUDENTS") {
    const res = await prisma.user.updateMany({
      where: { role: "STUDENT" },
      data: { passwordHash: null, mustChangePassword: true, lastLoginAt: null },
    });
    return NextResponse.json({
      ok: true,
      count: res.count,
      message: `Đã đặt lại mật khẩu cho ${res.count} học sinh.`,
    });
  }

  if (action === "UPDATE_POSITION") {
    const membershipId = String(body.membershipId ?? "").trim();
    const role = String(body.position ?? "STUDENT").trim();
    if (!membershipId) {
      return NextResponse.json({ error: "Thiếu membershipId." }, { status: 400 });
    }
    await prisma.classMembership.update({
      where: { id: membershipId },
      data: { role: role as never },
    });
    return NextResponse.json({ ok: true, message: "Đã cập nhật chức vụ." });
  }

  if (action === "ADD_CRITERION") {
    const label = String(body.label ?? "").trim();
    const points = Math.abs(Number(body.points ?? 1));
    const kind = body.kind === "NEGATIVE" ? "NEGATIVE" : "POSITIVE";
    const cls = await prisma.class.findFirst();
    if (!cls || !label) {
      return NextResponse.json({ error: "Thiếu tên tiêu chí." }, { status: 400 });
    }
    const key = `custom_${Date.now()}`;
    const created = await prisma.criterion.create({
      data: {
        classId: cls.id,
        key,
        label,
        kind,
        points: points || 1,
        isActive: true,
      },
    });
    return NextResponse.json({ ok: true, criterion: created });
  }

  if (action === "TOGGLE_CRITERION") {
    const id = String(body.id ?? "").trim();
    const isActive = Boolean(body.isActive);
    await prisma.criterion.update({ where: { id }, data: { isActive } });
    return NextResponse.json({ ok: true });
  }

  if (action === "SET_WEEK") {
    const weekName = String(body.weekName ?? "").trim();
    const cls = await prisma.class.findFirst();
    if (!cls || !weekName) {
      return NextResponse.json({ error: "Thiếu tên tuần." }, { status: 400 });
    }
    const active = await prisma.competitionPeriod.findFirst({
      where: { classId: cls.id, isActive: true },
    });
    if (active) {
      await prisma.competitionPeriod.update({
        where: { id: active.id },
        data: { name: weekName },
      });
    } else {
      await prisma.competitionPeriod.create({
        data: {
          classId: cls.id,
          name: weekName,
          startDate: new Date(),
          endDate: new Date(Date.now() + 7 * 86400000),
          isActive: true,
        },
      });
    }
    return NextResponse.json({ ok: true, message: `Đã cập nhật tuần hiện tại thành "${weekName}".` });
  }

  if (action === "MOVE_TEAM") {
    const membershipId = String(body.membershipId ?? "").trim();
    const teamId = String(body.teamId ?? "").trim() || null;
    if (!membershipId) {
      return NextResponse.json({ error: "Thiếu membershipId." }, { status: 400 });
    }
    await prisma.classMembership.update({
      where: { id: membershipId },
      data: { teamId },
    });
    return NextResponse.json({ ok: true, message: "Đã chuyển tổ cho học sinh." });
  }

  if (action === "ADD_STUDENT") {
    const fullName = String(body.fullName ?? "").trim();
    const teamId = String(body.teamId ?? "").trim() || null;
    const cls = await prisma.class.findFirst();
    if (!cls || !fullName) {
      return NextResponse.json({ error: "Vui lòng nhập họ tên học sinh." }, { status: 400 });
    }
    const newUser = await prisma.user.create({
      data: {
        fullName,
        email: `hs_${Date.now()}@a6class.local`,
        role: "STUDENT",
        status: "ACTIVE",
        mustChangePassword: true,
      },
    });
    await prisma.classMembership.create({
      data: {
        userId: newUser.id,
        classId: cls.id,
        teamId,
        role: "STUDENT",
      },
    });
    return NextResponse.json({ ok: true, message: `Đã thêm học sinh ${fullName}.` });
  }

  if (action === "CLEAR_ALL_POINTS") {
    const cls = await prisma.class.findFirst();
    if (!cls) return NextResponse.json({ error: "Không tìm thấy lớp." }, { status: 404 });
    const res = await prisma.pointTransaction.deleteMany({ where: { classId: cls.id } });
    return NextResponse.json({
      ok: true,
      message: `Đã xóa ${res.count} lượt điểm để bắt đầu mới (0đ).`,
    });
  }

  if (action === "SYNC_OFFICIAL_CRITERIA") {
    const cls = await prisma.class.findFirst();
    if (!cls) return NextResponse.json({ error: "Không tìm thấy lớp." }, { status: 404 });

    const officialKeys = ALL_CRITERIA.map((c) => c.key);
    await prisma.criterion.updateMany({
      where: { classId: cls.id, key: { notIn: officialKeys } },
      data: { isActive: false },
    });

    for (const c of ALL_CRITERIA) {
      await prisma.criterion.upsert({
        where: { classId_key: { classId: cls.id, key: c.key } },
        update: {
          label: c.label,
          kind: c.kind,
          points: c.kind === "NEGATIVE" ? 1 : c.defaultPoints,
          sortOrder: c.sortOrder,
          isActive: true,
        },
        create: {
          classId: cls.id,
          key: c.key,
          label: c.label,
          kind: c.kind,
          points: c.kind === "NEGATIVE" ? 1 : c.defaultPoints,
          sortOrder: c.sortOrder,
          isActive: true,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      message: `Đã đồng bộ ${ALL_CRITERIA.length} tiêu chí chuẩn 12A6 (vi phạm chỉ đếm số lần).`,
    });
  }

  return NextResponse.json({ error: "Hành động không hỗ trợ." }, { status: 400 });
}
