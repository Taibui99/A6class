import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current";
import { isStaff } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";
import { PraiseHubClient, type ReactionKind, type SocialPost } from "./praise-hub-client";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 6;

export default async function PraisePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const membership = await prisma.classMembership.findFirst({
    where: { userId: user.id },
    select: { classId: true },
  });
  const classId =
    membership?.classId ?? (await prisma.class.findFirst({ select: { id: true } }))?.id;

  const [praises, peers, rawFeedPosts, rawLocketPosts] = classId
    ? await Promise.all([
        prisma.pointTransaction.findMany({
          where: { classId, amount: { gt: 0 }, targetUserId: { not: null }, approvalStatus: "APPROVED" },
          orderBy: { createdAt: "desc" },
          take: 15,
          select: {
            id: true,
            amount: true,
            reason: true,
            note: true,
            targetUser: { select: { fullName: true } },
            targetTeam: { select: { name: true } },
            giver: { select: { fullName: true } },
          },
        }),
        prisma.classMembership.findMany({
          where: { classId, userId: { not: user.id }, user: { role: "STUDENT", status: "ACTIVE" } },
          include: {
            user: { select: { id: true, fullName: true, avatarUrl: true } },
            team: { select: { name: true } },
          },
          orderBy: { user: { fullName: "asc" } },
        }),
        prisma.post.findMany({
          where: { classId, NOT: { content: { startsWith: "[[LOCKET]]" } } },
          orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
          take: PAGE_SIZE + 1,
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
        }),
        prisma.post.findMany({
          where: { classId, content: { startsWith: "[[LOCKET]]" } },
          orderBy: { createdAt: "desc" },
          take: PAGE_SIZE + 1,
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
        }),
      ])
    : [[], [], [], []];

  const mapRows = (rows: typeof rawFeedPosts): SocialPost[] =>
    rows.map((p) => {
      const isLocket = p.content.startsWith("[[LOCKET]]");
      const counts: Record<ReactionKind, number> = {
        LIKE: 0,
        LOVE: 0,
        CELEBRATE: 0,
        INSIGHTFUL: 0,
      };
      let myReaction: ReactionKind | null = null;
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

  const hasMorePosts = rawFeedPosts.length > PAGE_SIZE;
  const slicedPosts = hasMorePosts ? rawFeedPosts.slice(0, PAGE_SIZE) : rawFeedPosts;
  const nextPostCursor = hasMorePosts ? slicedPosts[slicedPosts.length - 1]?.id ?? null : null;

  const hasMoreLocket = rawLocketPosts.length > PAGE_SIZE;
  const slicedLocket = hasMoreLocket ? rawLocketPosts.slice(0, PAGE_SIZE) : rawLocketPosts;
  const nextLocketCursor = hasMoreLocket ? slicedLocket[slicedLocket.length - 1]?.id ?? null : null;

  return (
    <PraiseHubClient
      currentUserId={user.id}
      currentUserName={user.fullName}
      currentUserAvatarUrl={user.avatarUrl ?? null}
      isTeacher={isStaff(user.role)}
      initialPosts={[...mapRows(slicedPosts), ...mapRows(slicedLocket)]}
      initialPostCursor={nextPostCursor}
      initialLocketCursor={nextLocketCursor}
      praises={praises.map((p) => ({
        id: p.id,
        amount: p.amount,
        reason: p.reason,
        note: p.note,
        targetName: p.targetUser?.fullName ?? "Học sinh",
        teamName: p.targetTeam?.name ?? "Lớp",
        giverName: p.giver.fullName,
      }))}
      peers={peers.map((p) => ({
        id: p.user.id,
        fullName: p.user.fullName,
        teamName: p.team?.name ?? "12A6",
      }))}
    />
  );
}
