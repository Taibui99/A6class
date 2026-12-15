import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { checkRateLimit } from "@/lib/security/rate-limit";

const VALID_TYPES = ["LIKE", "LOVE", "CELEBRATE", "INSIGHTFUL"] as const;
type ReactionKind = (typeof VALID_TYPES)[number];

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const rl = checkRateLimit(`react:${user.id}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Thao tác quá nhanh, thử lại sau ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const { id: postId } = await context.params;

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

  const body = await req.json().catch(() => ({}));
  const type = VALID_TYPES.includes(body.type) ? (body.type as ReactionKind) : "LIKE";

  const existing = await prisma.reaction.findUnique({
    where: { userId_postId: { userId: user.id, postId } },
  });

  let myReaction: ReactionKind | null = type;

  if (existing) {
    if (existing.type === type) {
      await prisma.reaction.delete({ where: { id: existing.id } });
      myReaction = null;
    } else {
      await prisma.reaction.update({ where: { id: existing.id }, data: { type } });
    }
  } else {
    await prisma.reaction.create({
      data: { userId: user.id, postId, type },
    });
  }

  const all = await prisma.reaction.findMany({
    where: { postId },
    select: { type: true },
  });

  const counts: Record<ReactionKind, number> = {
    LIKE: 0,
    LOVE: 0,
    CELEBRATE: 0,
    INSIGHTFUL: 0,
  };
  for (const r of all) {
    counts[r.type] += 1;
  }

  return NextResponse.json({ myReaction, counts });
}
