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
      <div className="relative overflow-hidden rounded-[28px] border border-rose-200/80 bg-gradient-to-r from-rose-100 via-pink-50 to-amber-50 p-6 shadow-xs">
        <div className="pointer-events-none absolute -right-8 -top-8 size-36 rounded-full bg-rose-300/20 blur-2xl" />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white/85 px-3 py-1 text-[11px] font-black text-rose-600">
              <Heart className="size-3.5 fill-rose-500" />
              <span>BẢNG VINH DANH NHỮNG TẤM GƯƠNG TÍCH CỰC</span>
            </div>
            <h1 className="text-xl font-black text-[#173B82] sm:text-2xl">
              🌸 Vườn Hoa Việc Tốt &amp; Tuyên Dương
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Mỗi hành động đẹp, mỗi nỗ lực học tập đều là những bông hoa tươi thắm xây dựng tập thể lớp hạnh phúc.
            </p>
          </div>
          <div className="shrink-0 rounded-2xl border border-rose-200 bg-white/90 px-4 py-2.5 text-center shadow-2xs">
            <div className="text-2xl font-black text-rose-600">{praises.length}</div>
            <div className="text-[11px] font-bold text-slate-500">Bông hoa việc tốt</div>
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
        <div className="rounded-3xl border border-rose-100 bg-white p-10 text-center text-xs text-slate-400">
          Chưa có lượt tuyên dương nào được ghi nhận.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {praises.map((p) => {
            const name = p.targetUser?.fullName ?? "Học sinh";
            return (
              <div
                key={p.id}
                className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-3xl border border-rose-100 bg-white p-5 shadow-xs"
              >
                <div className="pointer-events-none absolute -right-6 -top-6 size-20 rounded-full bg-rose-200/35 blur-xl" />
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-400 text-base font-black text-white shadow-xs">
                      {name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-[#173B82]">{name}</div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {p.targetTeam?.name ?? "Lớp"}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700">
                    <Sparkles className="size-3" />+{p.amount}đ
                  </span>
                </div>

                <div className="rounded-2xl border border-amber-100 bg-[#FFFCF5] p-3 text-xs font-semibold text-[#17365D]">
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
