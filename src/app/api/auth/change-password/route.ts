import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/session";

export async function POST(req: Request) {
  const actor = await getCurrentUser();
  if (!actor) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });

  const body = await req.json();
  const targetUserId = body.targetUserId ? String(body.targetUserId) : actor.id;
  const newPassword = String(body.newPassword ?? "").trim();

  if (newPassword.length < 6) {
    return NextResponse.json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự." }, { status: 400 });
  }

  // Teacher resetting someone else's password
  if (targetUserId !== actor.id) {
    if (!isStaff(actor.role)) {
      return NextResponse.json({ error: "Chỉ giáo viên mới có quyền đặt lại mật khẩu cho học sinh." }, { status: 403 });
    }
    await prisma.user.update({
      where: { id: targetUserId },
      data: { passwordHash: hashPassword(newPassword), mustChangePassword: true },
    });
    return NextResponse.json({ ok: true });
  }

  // Self changing own password
  const currentPassword = String(body.currentPassword ?? "");
  const dbUser = await prisma.user.findUnique({
    where: { id: actor.id },
    select: { passwordHash: true, role: true },
  });
  if (!dbUser) return NextResponse.json({ error: "Không tìm thấy tài khoản." }, { status: 404 });

  const isTeacher = dbUser.role === "TEACHER" || dbUser.role === "ADMIN";
  if (!verifyPassword(currentPassword, dbUser.passwordHash, isTeacher)) {
    return NextResponse.json({ error: "Mật khẩu hiện tại không đúng." }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: actor.id },
    data: { passwordHash: hashPassword(newPassword), mustChangePassword: false },
  });
  return NextResponse.json({ ok: true });
}
