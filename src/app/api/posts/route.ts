import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const kind = body.kind === "LOCKET" ? "LOCKET" : "POST";
  const rawContent = String(body.content ?? "").trim();
  const imageUrls: string[] = Array.isArray(body.imageUrls)
    ? body.imageUrls.filter((u: unknown) => typeof u === "string" && u.length > 0).slice(0, 4)
    : [];

  if (!rawContent && imageUrls.length === 0) {
    return NextResponse.json({ error: "Vui lòng nhập nội dung hoặc thêm ảnh." }, { status: 400 });
  }
  if (kind === "LOCKET" && imageUrls.length === 0) {
    return NextResponse.json({ error: "Locket cần có ít nhất 1 bức ảnh." }, { status: 400 });
  }

  const membership = await prisma.classMembership.findFirst({
    where: { userId: user.id },
    select: { classId: true },
  });
  const classId =
    membership?.classId ?? (await prisma.class.findFirst({ select: { id: true } }))?.id;

  if (!classId) {
    return NextResponse.json({ error: "Không tìm thấy lớp học." }, { status: 404 });
  }

  const content = kind === "LOCKET" ? `[[LOCKET]]${rawContent}` : rawContent;
  const isPinned = isStaff(user.role) && Boolean(body.isPinned) && kind === "POST";

  const post = await prisma.post.create({
    data: {
      classId,
      authorId: user.id,
      content,
      imageUrls,
      isPinned,
    },
    include: {
      author: { select: { id: true, fullName: true, role: true } },
    },
  });

  return NextResponse.json({ post });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Thiếu ID bài đăng." }, { status: 400 });
  }

  const post = await prisma.post.findUnique({ where: { id }, select: { id: true, authorId: true } });
  if (!post) {
    return NextResponse.json({ error: "Không tìm thấy bài đăng." }, { status: 404 });
  }
  if (post.authorId !== user.id && !isStaff(user.role)) {
    return NextResponse.json({ error: "Bạn không có quyền xóa bài này." }, { status: 403 });
  }

  await prisma.$transaction([
    prisma.reaction.deleteMany({ where: { postId: id } }),
    prisma.comment.deleteMany({ where: { postId: id } }),
    prisma.post.delete({ where: { id } }),
  ]);

  return NextResponse.json({ ok: true });
}
