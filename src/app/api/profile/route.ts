import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isSafeImageDataUrl, sanitizeUserText } from "@/lib/security/share-crypto";

const PRESET_AVATARS = new Set([
  "/avatars/lotus.jpg",
  "/avatars/sky.jpg",
  "/avatars/sun.jpg",
  "/avatars/cat.jpg",
  "/avatars/star.jpg",
  "/avatars/flower.jpg",
  "preset:lotus",
  "preset:sky",
  "preset:sun",
  "preset:cat",
  "preset:star",
  "preset:flower",
]);

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const rl = checkRateLimit(`profile:${user.id}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Cập nhật quá nhanh, thử lại sau ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const nickname = sanitizeUserText(body.nickname, 40) || null;
  const bio = sanitizeUserText(body.bio, 160) || null;

  let avatarUrl: string | null | undefined = undefined;
  if (body.avatarUrl === null || body.avatarUrl === "") {
    avatarUrl = null;
  } else if (typeof body.avatarUrl === "string") {
    if (PRESET_AVATARS.has(body.avatarUrl) || isSafeImageDataUrl(body.avatarUrl)) {
      avatarUrl = body.avatarUrl;
    } else {
      return NextResponse.json({ error: "Ảnh đại diện không hợp lệ." }, { status: 400 });
    }
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      nickname,
      bio,
      ...(avatarUrl !== undefined ? { avatarUrl } : {}),
    },
    select: {
      id: true,
      nickname: true,
      bio: true,
      avatarUrl: true,
    },
  });

  return NextResponse.json({ profile: updated });
}
