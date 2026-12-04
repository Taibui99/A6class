import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";

async function resolveClassId(userId: string): Promise<string | null> {
  const m = await prisma.classMembership.findFirst({
    where: { userId },
    select: { classId: true },
  });
  if (m) return m.classId;
  const cls = await prisma.class.findFirst({ select: { id: true } });
  return cls?.id ?? null;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const classId = await resolveClassId(user.id);
  if (!classId) return NextResponse.json({ duties: [] });

  const duties = await prisma.weeklyGameDuty.findMany({
    where: { classId },
    orderBy: [{ weekNumber: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ duties });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) {
    return NextResponse.json({ error: "Chỉ giáo viên mới có quyền phân công" }, { status: 403 });
  }
  const classId = await resolveClassId(user.id);
  if (!classId) return NextResponse.json({ error: "Chưa có lớp học" }, { status: 400 });

  const body = await req.json();
  const gameName = String(body.gameName ?? "").trim();
  const assignedNames = String(body.assignedNames ?? "").trim();
  const weekNumber = Number(body.weekNumber) || 1;
  if (!gameName || !assignedNames) {
    return NextResponse.json({ error: "Vui lòng nhập tên trò chơi và người/tổ phụ trách" }, { status: 400 });
  }

  const duty = await prisma.weeklyGameDuty.create({
    data: {
      classId,
      weekNumber,
      weekLabel: String(body.weekLabel ?? `Tuần ${weekNumber}`).trim(),
      assignedNames,
      gameName,
      materials: body.materials ? String(body.materials).trim() : null,
      description: body.description ? String(body.description).trim() : null,
      status: body.status ? String(body.status) : "UPCOMING",
      createdByName: user.fullName,
    },
  });
  return NextResponse.json({ duty });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) {
    return NextResponse.json({ error: "Chỉ giáo viên mới có quyền cập nhật" }, { status: 403 });
  }
  const body = await req.json();
  const id = String(body.id ?? "");
  if (!id) return NextResponse.json({ error: "Thiếu id" }, { status: 400 });

  const duty = await prisma.weeklyGameDuty.update({
    where: { id },
    data: {
      ...(body.weekNumber !== undefined ? { weekNumber: Number(body.weekNumber) } : {}),
      ...(body.weekLabel !== undefined ? { weekLabel: String(body.weekLabel) } : {}),
      ...(body.assignedNames !== undefined ? { assignedNames: String(body.assignedNames) } : {}),
      ...(body.gameName !== undefined ? { gameName: String(body.gameName) } : {}),
      ...(body.materials !== undefined ? { materials: body.materials ? String(body.materials) : null } : {}),
      ...(body.description !== undefined ? { description: body.description ? String(body.description) : null } : {}),
      ...(body.status !== undefined ? { status: String(body.status) } : {}),
    },
  });
  return NextResponse.json({ duty });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) {
    return NextResponse.json({ error: "Chỉ giáo viên mới có quyền xóa" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Thiếu id" }, { status: 400 });

  await prisma.weeklyGameDuty.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
