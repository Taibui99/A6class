import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeUserText } from "@/lib/security/share-crypto";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const rl = checkRateLimit(`comment:${user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Bình luận quá nhanh, thử lại sau ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const { id: postId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const content = sanitizeUserText(body.content, 500);
  if (!content) {
    return NextResponse.json({ error: "Nội dung bình luận trống." }, { status: 400 });
  }

  const [membership, post] = await Promise.all([
    prisma.classMembership.findFirst({
      where: { userId: user.id },
      select: { classId: true },
    }),
    prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, classId: true },
    }),
  ]);

  if (!post || (membership && post.classId !== membership.classId)) {
    return NextResponse.json({ error: "Không tìm thấy bài đăng." }, { status: 404 });
  }

  const comment = await prisma.comment.create({
    data: {
      postId,
      authorId: user.id,
      content,
    },
    include: {
      author: { select: { id: true, fullName: true, role: true, avatarUrl: true } },
    },
  });

  return NextResponse.json({
    comment: {
      id: comment.id,
      authorId: comment.author.id,
      authorName: comment.author.fullName,
      authorRole: comment.author.role,
      authorAvatarUrl: comment.author.avatarUrl ?? null,
      content: comment.content,
      createdAt: comment.createdAt.toISOString(),
    },
  });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const { id: postId } = await context.params;
  const { searchParams } = new URL(req.url);
  const commentId = searchParams.get("commentId")?.trim();
  if (!commentId) {
    return NextResponse.json({ error: "Thiếu mã bình luận." }, { status: 400 });
  }

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: {
      id: true,
      postId: true,
      authorId: true,
      post: { select: { authorId: true } },
    },
  });

  if (!comment || comment.postId !== postId) {
    return NextResponse.json({ error: "Không tìm thấy bình luận." }, { status: 404 });
  }

  const isStaffUser = user.role === "TEACHER" || user.role === "ADMIN";
  const canDelete =
    isStaffUser || comment.authorId === user.id || comment.post.authorId === user.id;
  if (!canDelete) {
    return NextResponse.json({ error: "Bạn không có quyền xóa bình luận này." }, { status: 403 });
  }

  await prisma.comment.delete({ where: { id: commentId } });
  return NextResponse.json({ ok: true, deletedId: commentId });
}
