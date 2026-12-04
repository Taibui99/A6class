import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";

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

  return NextResponse.json({ error: "Hành động không hỗ trợ." }, { status: 400 });
}
