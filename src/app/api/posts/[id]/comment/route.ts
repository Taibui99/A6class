import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const { id: postId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const content = String(body.content ?? "").trim();
  if (!content) {
    return NextResponse.json({ error: "Nội dung bình luận trống." }, { status: 400 });
  }

  const comment = await prisma.comment.create({
    data: {
      postId,
      authorId: user.id,
      content,
    },
    include: {
      author: { select: { id: true, fullName: true, role: true } },
    },
  });

  return NextResponse.json({
    comment: {
      id: comment.id,
      authorId: comment.author.id,
      authorName: comment.author.fullName,
      authorRole: comment.author.role,
      content: comment.content,
      createdAt: comment.createdAt.toISOString(),
    },
  });
}
