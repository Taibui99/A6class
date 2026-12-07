import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";
import { TrendingUp, TrendingDown, Users } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";

export const dynamic = "force-dynamic";

export default async function StatsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const cls = await prisma.class.findFirst();
  const [teams, transactions] = cls
    ? await Promise.all([
        prisma.team.findMany({
          where: { classId: cls.id },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        }),
        prisma.pointTransaction.findMany({
          where: { classId: cls.id, approvalStatus: "APPROVED" },
          select: {
            amount: true,
            reason: true,
            targetTeamId: true,
          },
        }),
      ])
    : [[], []];

  const totalPlus = transactions
    .filter((t) => t.amount > 0)
    .reduce((acc, t) => acc + t.amount, 0);
  const totalMinus = transactions
    .filter((t) => t.amount < 0)
    .reduce((acc, t) => acc + Math.abs(t.amount), 0);

  const teamStats = teams.map((team) => {
    const teamTx = transactions.filter((t) => t.targetTeamId === team.id);
    const plus = teamTx.filter((t) => t.amount > 0).reduce((a, b) => a + b.amount, 0);
    const minus = teamTx.filter((t) => t.amount < 0).reduce((a, b) => a + Math.abs(b.amount), 0);
    return { id: team.id, name: team.name, plus, minus, net: plus - minus };
  });

  const maxNet = Math.max(1, ...teamStats.map((t) => Math.max(1, t.net)));

  const reasonCounts = new Map<string, { count: number; sum: number }>();
  for (const t of transactions) {
    const cur = reasonCounts.get(t.reason) ?? { count: 0, sum: 0 };
    reasonCounts.set(t.reason, { count: cur.count + 1, sum: cur.sum + t.amount });
  }
  const topReasons = [...reasonCounts.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 8);

  return (
    <div className="space-y-4">
      <PageHero
        badge="🌸 THỐNG KÊ THI ĐUA"
        title="Thống kê thi đua Lớp 12A6"
        subtitle="Tổng hợp điểm cộng, điểm trừ theo tổ và các tiêu chí nổi bật."
      />

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-3xl border border-emerald-100 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
            <TrendingUp className="size-3.5" /> Điểm cộng
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-700">+{totalPlus}</p>
        </div>
        <div className="rounded-3xl border border-rose-100 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1 text-[11px] font-bold text-rose-600">
            <TrendingDown className="size-3.5" /> Điểm trừ
          </p>
          <p className="mt-1 text-2xl font-black text-rose-600">-{totalMinus}</p>
        </div>
        <div className="rounded-3xl border border-pink-100 bg-white p-4 shadow-xs">
          <p className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
            <Users className="size-3.5 text-rose-500" /> Lượt ghi
          </p>
          <p className="mt-1 text-2xl font-black text-slate-900">{transactions.length}</p>
        </div>
      </div>

      {/* Team comparison */}
      <div className="rounded-3xl border border-rose-100 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-extrabold text-slate-900">So sánh điểm theo Tổ</h2>
        <div className="mt-3 space-y-3">
          {teamStats.map((t) => {
            const pct = Math.max(6, Math.round((Math.max(0, t.net) / maxNet) * 100));
            return (
              <div key={t.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-700">{t.name}</span>
                  <span className="text-rose-600">
                    {t.net}đ <span className="text-[11px] font-normal text-slate-400">(+{t.plus} / -{t.minus})</span>
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-pink-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#EC4899] to-[#F43F5E]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top reasons */}
      <div className="rounded-3xl border border-rose-100 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-extrabold text-slate-900">Tiêu chí xuất hiện nhiều nhất</h2>
        <div className="mt-3 space-y-2">
          {topReasons.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">Chưa có dữ liệu.</p>
          ) : (
            topReasons.map(([label, stat]) => (
              <div
                key={label}
                className="flex items-center justify-between rounded-2xl border border-pink-100 bg-pink-50/40 px-3 py-2 text-xs"
              >
                <span className="font-bold text-slate-800">{label}</span>
                <span className="text-slate-500">
                  {stat.count} lượt •{" "}
                  <strong className={stat.sum >= 0 ? "text-emerald-600" : "text-rose-600"}>
                    {stat.sum > 0 ? `+${stat.sum}` : stat.sum}đ
                  </strong>
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
