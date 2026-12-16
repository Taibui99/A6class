import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  encryptMediaBuffer,
  generateShareCode,
  isSafeImageDataUrl,
  parseImageDataUrl,
  sanitizeUserText,
} from "@/lib/security/share-crypto";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind") === "LOCKET" ? "LOCKET" : "POST";
  const cursor = searchParams.get("cursor") || undefined;
  const take = Math.min(20, Math.max(4, Number(searchParams.get("take") ?? 12)));

  const membership = await prisma.classMembership.findFirst({
    where: { userId: user.id },
    select: { classId: true },
  });
  const classId =
    membership?.classId ?? (await prisma.class.findFirst({ select: { id: true } }))?.id;

  if (!classId) {
    return NextResponse.json({ posts: [], nextCursor: null });
  }

  const where =
    kind === "LOCKET"
      ? { classId, content: { startsWith: "[[LOCKET]]" } }
      : { classId, NOT: { content: { startsWith: "[[LOCKET]]" } } };

  const rows = await prisma.post.findMany({
    where,
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: {
      author: { select: { id: true, fullName: true, role: true, avatarUrl: true } },
      reactions: { select: { userId: true, type: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, fullName: true, role: true, avatarUrl: true } },
        },
      },
    },
  });

  const hasMore = rows.length > take;
  const sliced = hasMore ? rows.slice(0, take) : rows;
  const nextCursor = hasMore ? sliced[sliced.length - 1]?.id ?? null : null;

  const posts = sliced.map((p) => {
    const isLocket = p.content.startsWith("[[LOCKET]]");
    const counts = { LIKE: 0, LOVE: 0, CELEBRATE: 0, INSIGHTFUL: 0 };
    let myReaction: string | null = null;
    for (const r of p.reactions) {
      counts[r.type] += 1;
      if (r.userId === user.id) myReaction = r.type;
    }
    return {
      id: p.id,
      shareCode: p.shareCode,
      kind: isLocket ? "LOCKET" : "POST",
      authorId: p.author.id,
      authorName: p.author.fullName,
      authorRole: p.author.role,
      authorAvatarUrl: p.author.avatarUrl ?? null,
      content: isLocket ? p.content.slice("[[LOCKET]]".length) : p.content,
      imageUrls: p.imageUrls,
      isPinned: p.isPinned,
      createdAt: p.createdAt.toISOString(),
      counts,
      myReaction,
      comments: p.comments.map((c) => ({
        id: c.id,
        authorId: c.author.id,
        authorName: c.author.fullName,
        authorRole: c.author.role,
        authorAvatarUrl: c.author.avatarUrl ?? null,
        content: c.content,
        createdAt: c.createdAt.toISOString(),
      })),
    };
  });

  return NextResponse.json({ posts, nextCursor });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const rl = checkRateLimit(`post:${user.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Bạn đăng bài quá nhanh, vui lòng thử lại sau ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const kind = body.kind === "LOCKET" ? "LOCKET" : "POST";
  const rawContent = sanitizeUserText(body.content, 2000);
  const imageUrls: string[] = Array.isArray(body.imageUrls)
    ? body.imageUrls.filter(isSafeImageDataUrl).slice(0, 4)
    : [];

  if (!rawContent && imageUrls.length === 0) {
    return NextResponse.json({ error: "Vui lòng nhập nội dung hoặc thêm ảnh." }, { status: 400 });
  }
  if (kind === "LOCKET" && imageUrls.length === 0) {
    return NextResponse.json(
      { error: "Khoảng Khắc 12A6 cần có ít nhất 1 bức ảnh." },
      { status: 400 }
    );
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
  const shareCode = generateShareCode(9);

  // Convert base64 data URLs -> SHA-256 deduplicated, AES-256-GCM encrypted binary MediaAssets
  const storedImageUrls: string[] = [];
  for (const rawUrl of imageUrls) {
    const parsed = parseImageDataUrl(rawUrl);
    if (!parsed) continue;
    const existing = await prisma.mediaAsset.findUnique({
      where: { sha256: parsed.sha256 },
      select: { id: true },
    });
    if (existing) {
      storedImageUrls.push(`/api/media/${existing.id}`);
      continue;
    }
    const encrypted = encryptMediaBuffer(parsed.buffer);
    const created = await prisma.mediaAsset.create({
      data: {
        sha256: parsed.sha256,
        mime: parsed.mime,
        data: new Uint8Array(encrypted),
      },
      select: { id: true },
    });
    storedImageUrls.push(`/api/media/${created.id}`);
  }

  const post = await prisma.post.create({
    data: {
      shareCode,
      classId,
      authorId: user.id,
      content,
      imageUrls: storedImageUrls,
      isPinned,
    },
    include: {
      author: { select: { id: true, fullName: true, role: true, avatarUrl: true } },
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

  const [membership, post] = await Promise.all([
    prisma.classMembership.findFirst({
      where: { userId: user.id },
      select: { classId: true },
    }),
    prisma.post.findUnique({
      where: { id },
      select: { id: true, authorId: true, classId: true },
    }),
  ]);

  if (!post || (membership && post.classId !== membership.classId)) {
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
