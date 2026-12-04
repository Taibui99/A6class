import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, SESSION_COOKIE, signSessionToken, verifyPassword } from "@/lib/auth/session";

export async function POST(req: Request) {
  const body = await req.json();
  const userId = String(body.userId ?? "").trim();
  const password = String(body.password ?? "");

  if (!userId || !password) {
    return NextResponse.json({ error: "Vui lòng chọn tên và nhập mật khẩu." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, fullName: true, role: true, status: true, passwordHash: true, mustChangePassword: true },
  });

  if (!user || user.status !== "ACTIVE") {
    return NextResponse.json({ error: "Tài khoản không tồn tại hoặc đang bị khóa." }, { status: 404 });
  }

  const isTeacher = user.role === "TEACHER" || user.role === "ADMIN";
  const ok = verifyPassword(password, user.passwordHash, isTeacher);
  if (!ok) {
    return NextResponse.json(
      {
        error: isTeacher
          ? "Mật khẩu không đúng (mật khẩu mặc định GVCN: admin123)."
          : "Mật khẩu không đúng (mật khẩu mặc định học sinh: 123456).",
      },
      { status: 401 }
    );
  }

  // Persist default hash on first login if missing + update lastLoginAt
  const updateData: Record<string, unknown> = { lastLoginAt: new Date() };
  if (!user.passwordHash) {
    updateData.passwordHash = hashPassword(password);
  }
  await prisma.user.update({ where: { id: user.id }, data: updateData });

  const token = signSessionToken(user.id);
  const res = NextResponse.json({
    ok: true,
    user: { id: user.id, fullName: user.fullName, role: user.role },
    mustChangePassword: user.mustChangePassword,
  });

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.headers.get("x-forwarded-proto") === "https",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return res;
}
