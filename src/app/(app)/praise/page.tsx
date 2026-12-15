import { redirect } from "next/navigation";
import { Award, Heart, Sparkles } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/current";
import { prisma } from "@/lib/prisma";
import { PraiseSendForm } from "./praise-send-form";

export const dynamic = "force-dynamic";

export default async function PraisePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const membership = await prisma.classMembership.findFirst({
    where: { userId: user.id },
    select: { classId: true },
  });
  const classId =
    membership?.classId ?? (await prisma.class.findFirst({ select: { id: true } }))?.id;

  const [praises, peers] = classId
    ? await Promise.all([
        prisma.pointTransaction.findMany({
          where: { classId, amount: { gt: 0 }, targetUserId: { not: null }, approvalStatus: "APPROVED" },
          orderBy: { createdAt: "desc" },
          take: 48,
          select: {
            id: true,
            amount: true,
            reason: true,
            note: true,
            createdAt: true,
            targetUser: { select: { fullName: true } },
            targetTeam: { select: { name: true } },
            giver: { select: { fullName: true } },
          },
        }),
        prisma.classMembership.findMany({
          where: { classId, userId: { not: user.id }, user: { role: "STUDENT", status: "ACTIVE" } },
          include: {
            user: { select: { id: true, fullName: true } },
            team: { select: { name: true } },
          },
          orderBy: { user: { fullName: "asc" } },
        }),
      ])
    : [[], []];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-rose-200/60 bg-gradient-to-br from-rose-50/90 via-white to-pink-50/60 p-6 shadow-[0_2px_10px_rgba(24,24,27,0.03)]">
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-rose-600 ring-1 ring-rose-200/70">
              <Heart className="size-3.5 fill-rose-500" />
              <span>BẢNG VINH DANH LỚP 12A6</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">
              🌸 Vườn hoa việc tốt &amp; Tuyên dương
            </h1>
            <p className="mt-1 text-xs text-zinc-500 sm:text-sm">
              Mỗi hành động đẹp, mỗi nỗ lực học tập đều là những bông hoa tươi thắm xây dựng tập thể lớp hạnh phúc.
            </p>
          </div>
          <div className="shrink-0 rounded-2xl border border-zinc-200/75 bg-white px-5 py-3 text-center shadow-2xs">
            <div className="text-2xl font-bold tabular-nums text-rose-600">{praises.length}</div>
            <div className="text-[11px] font-medium text-zinc-500">Bông hoa việc tốt</div>
          </div>
        </div>
      </div>

      <PraiseSendForm
        peers={peers.map((p) => ({
          id: p.user.id,
          fullName: p.user.fullName,
          teamName: p.team?.name ?? "12A6",
        }))}
      />

      {praises.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200/75 bg-white p-10 text-center text-xs text-zinc-400">
          Chưa có lượt tuyên dương nào được ghi nhận.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {praises.map((p) => {
            const name = p.targetUser?.fullName ?? "Học sinh";
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200/75 bg-white p-5 shadow-[0_2px_10px_rgba(24,24,27,0.03)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-sm font-bold text-rose-600 ring-1 ring-rose-100">
                      {name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-zinc-900">{name}</div>
                      <div className="text-[11px] font-medium text-zinc-500">
                        {p.targetTeam?.name ?? "Lớp"}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    <Sparkles className="size-3" />+{p.amount}đ
                  </span>
                </div>

                <div className="rounded-xl bg-zinc-50 p-3 text-xs font-medium text-zinc-700">
                  &ldquo;{p.reason}
                  {p.note ? ` — ${p.note}` : ""}&rdquo;
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-500">
                    <Award className="size-3.5" />
                    <span>{p.giver.fullName}</span>
                  </span>
                  <span>{new Date(p.createdAt).toLocaleDateString("vi-VN")}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
