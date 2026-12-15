import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { generateShareCode } from "@/lib/security/share-crypto";

/**
 * Ensures a post has a compact, cryptographically random 9-char shareCode.
 */
export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const rl = checkRateLimit(`share:${user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Tạo link quá nhanh, thử lại sau ${rl.retryAfterSec}s.` },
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
      select: { id: true, classId: true, shareCode: true },
    }),
  ]);

  if (!post || (membership && post.classId !== membership.classId)) {
    return NextResponse.json({ error: "Không tìm thấy bài đăng." }, { status: 404 });
  }

  if (post.shareCode) {
    return NextResponse.json({ shareCode: post.shareCode });
  }

  const shareCode = generateShareCode(9);
  const updated = await prisma.post.update({
    where: { id: post.id },
    data: { shareCode },
    select: { shareCode: true },
  });

  return NextResponse.json({ shareCode: updated.shareCode });
}
