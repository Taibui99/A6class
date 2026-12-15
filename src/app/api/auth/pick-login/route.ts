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
    select: {
      id: true,
      fullName: true,
      role: true,
      status: true,
      passwordHash: true,
      mustChangePassword: true,
      lastLoginAt: true,
    },
  });

  if (!user || user.status !== "ACTIVE") {
    return NextResponse.json({ error: "Tài khoản không tồn tại hoặc đang bị khóa." }, { status: 404 });
  }

  const isTeacher = user.role === "TEACHER" || user.role === "ADMIN";
  const isFirstTimeUser = !user.passwordHash && !user.lastLoginAt;

  let ok = false;
  let activatedOwnPassword = false;

  if (isFirstTimeUser) {
    // Lần đầu kích hoạt tài khoản mới: tự đặt mật khẩu riêng (>= 4 ký tự).
    if (password.trim().length < 4) {
      return NextResponse.json(
        { error: "Lần đầu vào lớp: hãy đặt mật khẩu mới tối thiểu 4 ký tự." },
        { status: 400 }
      );
    }
    ok = true;
    activatedOwnPassword = password !== "123456" && password !== "admin123";
  } else {
    ok = verifyPassword(password, user.passwordHash, isTeacher);
  }

  if (!ok) {
    return NextResponse.json(
      {
        error: "Mật khẩu không đúng. Vui lòng thử lại hoặc liên hệ GVCN để được hỗ trợ.",
      },
      { status: 401 }
    );
  }

  const updateData: Record<string, unknown> = { lastLoginAt: new Date() };
  if (!user.passwordHash) {
    updateData.passwordHash = hashPassword(password);
    if (activatedOwnPassword) {
      updateData.mustChangePassword = false;
    }
  }
  await prisma.user.update({ where: { id: user.id }, data: updateData });

  const token = signSessionToken(user.id);
  const res = NextResponse.json({
    ok: true,
    user: { id: user.id, fullName: user.fullName, role: user.role },
    mustChangePassword: activatedOwnPassword ? false : user.mustChangePassword,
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
