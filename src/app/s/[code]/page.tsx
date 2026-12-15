import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle, ArrowRight, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { decryptShareToken } from "@/lib/security/share-crypto";
import { LotusReactionIcon, type LotusReactionType } from "@/components/lotus-icons";

export const dynamic = "force-dynamic";

async function resolveSharedPost(code: string) {
  if (!code || code.length > 160) return null;

  // 1. Try 9-char opaque shareCode first
  if (/^[0-9A-Za-z]{6,24}$/.test(code)) {
    const byCode = await prisma.post.findUnique({
      where: { shareCode: code },
      include: {
        class: { select: { name: true, school: true } },
        author: { select: { fullName: true, role: true } },
        reactions: { select: { type: true } },
        comments: {
          orderBy: { createdAt: "asc" },
          include: {
            author: { select: { fullName: true, role: true } },
          },
        },
      },
    });
    if (byCode) return byCode;
  }

  // 2. Fallback: AES-256-GCM encrypted stateless token
  const decryptedId = decryptShareToken(code);
  if (!decryptedId) return null;

  return prisma.post.findUnique({
    where: { id: decryptedId },
    include: {
      class: { select: { name: true, school: true } },
      author: { select: { fullName: true, role: true } },
      reactions: { select: { type: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { fullName: true, role: true } },
        },
      },
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const post = await resolveSharedPost(code);
  if (!post) {
    return {
      title: "Liên kết không hợp lệ — A6Class",
      robots: { index: false, follow: false },
    };
  }
  const clean = post.content.startsWith("[[LOCKET]]")
    ? post.content.slice("[[LOCKET]]".length)
    : post.content;
  return {
    title: `Lớp ${post.class.name} · ${post.author.fullName}`,
    description: clean.slice(0, 140) || `Xem khoảnh khắc từ Lớp ${post.class.name}`,
    robots: { index: false, follow: false },
  };
}

const REACTION_META: ReadonlyArray<{ key: LotusReactionType; label: string }> = [
  { key: "LIKE", label: "Thích" },
  { key: "LOVE", label: "Tim" },
  { key: "CELEBRATE", label: "Haha" },
  { key: "INSIGHTFUL", label: "Cảm động" },
];

export default async function CompactEncryptedSharePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const post = await resolveSharedPost(code);

  if (!post) notFound();

  const isMoment = post.content.startsWith("[[LOCKET]]");
  const displayContent = isMoment ? post.content.slice("[[LOCKET]]".length) : post.content;
  const isTeacher = post.author.role === "TEACHER" || post.author.role === "ADMIN";

  const counts: Record<string, number> = {
    LIKE: 0,
    LOVE: 0,
    CELEBRATE: 0,
    INSIGHTFUL: 0,
  };
  for (const r of post.reactions) {
    counts[r.type] = (counts[r.type] ?? 0) + 1;
  }

  return (
    <div className="lotus-canvas min-h-dvh px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-xl space-y-4">
        {/* Top Class Header */}
        <div className="soft-card flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 via-rose-400 to-amber-300 text-xs font-black text-white">
              A6
            </span>
            <div>
              <p className="text-xs font-bold text-slate-900">
                Bảng tin Lớp {post.class.name}
              </p>
              <p className="flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                <ShieldCheck className="size-3" />
                Liên kết mã hóa · {post.class.school ?? "Trường THPT Lộc Ninh"}
              </p>
            </div>
          </div>

          <Link
            href="/praise"
            className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-pink-400 to-rose-400 px-3 py-1.5 text-xs font-bold text-white shadow-2xs"
          >
            <span>Vào A6Class</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {/* Shared Post Card */}
        <article className="soft-card overflow-hidden p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-400 text-sm font-bold text-white">
                {post.author.fullName.trim().split(" ").pop()?.charAt(0) ?? "A"}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-900">{post.author.fullName}</span>
                  {isTeacher && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      GVCN
                    </span>
                  )}
                  {isMoment && (
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                      Khoảng Khắc 12A6
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  {new Date(post.createdAt).toLocaleString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          </div>

          {displayContent && (
            <p className="mt-3.5 whitespace-pre-line text-sm leading-relaxed text-slate-800">
              {displayContent}
            </p>
          )}

          {post.imageUrls.length > 0 && (
            <div
              className={`mt-3.5 grid gap-2 ${
                post.imageUrls.length === 1 ? "grid-cols-1" : "grid-cols-2"
              }`}
            >
              {post.imageUrls.map((url, idx) => (
                <img
                  key={idx}
                  src={url}
                  alt="Ảnh Khoảng Khắc 12A6"
                  className="max-h-96 w-full rounded-2xl border border-pink-100 object-cover"
                />
              ))}
            </div>
          )}

          {/* Reaction Summary */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-pink-100/70 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {REACTION_META.map((r) => (
                <span
                  key={r.key}
                  className="inline-flex items-center gap-1 rounded-full bg-pink-50/70 px-2.5 py-1 text-xs font-semibold text-slate-700"
                >
                  <LotusReactionIcon type={r.key} className="size-4" />
                  <span className="tabular-nums">{counts[r.key] ?? 0}</span>
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <MessageCircle className="size-3.5" />
              {post.comments.length} bình luận
            </span>
          </div>

          {/* Comments */}
          {post.comments.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-pink-100/70 pt-3">
              {post.comments.map((c) => (
                <div key={c.id} className="rounded-2xl bg-pink-50/40 px-3.5 py-2.5 text-xs">
                  <span className="font-bold text-slate-900">{c.author.fullName}</span>
                  {(c.author.role === "TEACHER" || c.author.role === "ADMIN") && (
                    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      GVCN
                    </span>
                  )}
                  <p className="mt-0.5 text-slate-700">{c.content}</p>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
