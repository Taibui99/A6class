"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import {
  ApprovalCelebrationModal,
  type ApprovalCelebrationData,
} from "@/components/ui/approval-celebration-modal";

type ApprovalItem = {
  id: string;
  amount: number;
  reason: string;
  note: string | null;
  approvalStatus: string;
  targetName: string;
  teamName: string;
  giverId: string;
  giverName: string;
  createdAt: string;
};

export function ApprovalsClient({
  isTeacher,
  myUserId,
  items,
}: {
  isTeacher: boolean;
  myUserId: string;
  items: ApprovalItem[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<"PENDING" | "MINE" | "ALL">(
    isTeacher ? "PENDING" : "MINE"
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<ApprovalCelebrationData | null>(null);

  const pendingCount = items.filter((i) => i.approvalStatus === "PENDING").length;
  const mineCount = items.filter((i) => i.giverId === myUserId).length;
  const visible =
    filter === "PENDING"
      ? items.filter((i) => i.approvalStatus === "PENDING")
      : filter === "MINE"
        ? items.filter((i) => i.giverId === myUserId)
        : items;

  async function handleAction(id: string, action: "APPROVE" | "REJECT") {
    setBusyId(id);
    try {
      const res = await fetch("/api/activities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        if (action === "APPROVE" && json.celebration) {
          setCelebration(json.celebration as ApprovalCelebrationData);
        }
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <PageHero
        badge="🌸 DUYỆT ĐIỂM & LỊCH SỬ"
        title={isTeacher ? "Duyệt điểm & Lịch sử lớp" : "Lịch sử cộng / trừ điểm lớp"}
        subtitle={
          isTeacher
            ? `Có ${pendingCount} phiếu ghi nhận từ cán sự đang chờ GVCN duyệt.`
            : "Theo dõi toàn bộ lượt cộng/trừ điểm của lớp 12A6."
        }
        right={
          <div className="rounded-2xl border border-rose-200 bg-white/90 px-4 py-2 text-center shadow-2xs">
            <div className="text-xl font-black text-rose-600">{pendingCount}</div>
            <div className="text-[11px] font-bold text-slate-500">Đang chờ duyệt</div>
          </div>
        }
      />

      <div className="rounded-3xl border border-rose-100 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {!isTeacher && (
            <button
              type="button"
              onClick={() => setFilter("MINE")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                filter === "MINE"
                  ? "bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white shadow-xs"
                  : "border border-pink-200 bg-white text-slate-600"
              }`}
            >
              Phiếu tôi gửi ({mineCount})
            </button>
          )}
          <button
            type="button"
            onClick={() => setFilter("PENDING")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filter === "PENDING"
                ? "bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white shadow-xs"
                : "border border-pink-200 bg-white text-slate-600"
            }`}
          >
            Chờ duyệt ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filter === "ALL"
                ? "bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white shadow-xs"
                : "border border-pink-200 bg-white text-slate-600"
            }`}
          >
            Tất cả ({items.length})
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {visible.length === 0 ? (
          <div className="rounded-3xl border border-pink-100 bg-white p-8 text-center text-xs text-slate-400">
            Không có phiếu nào trong mục này.
          </div>
        ) : (
          visible.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-pink-100 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-extrabold text-slate-800">{item.targetName}</span>
                  {item.teamName && (
                    <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                      {item.teamName}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.approvalStatus === "APPROVED"
                        ? "bg-emerald-50 text-emerald-700"
                        : item.approvalStatus === "PENDING"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.approvalStatus === "APPROVED"
                      ? "Đã duyệt"
                      : item.approvalStatus === "PENDING"
                        ? "Chờ duyệt"
                        : "Từ chối"}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-700">{item.reason}</p>
                <p className="text-[11px] text-slate-400">Người ghi: {item.giverName}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`rounded-xl px-2.5 py-1 text-xs font-black ${
                    item.amount >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
                  }`}
                >
                  {item.amount > 0 ? `+${item.amount}` : item.amount}đ
                </span>

                {isTeacher && item.approvalStatus === "PENDING" && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleAction(item.id, "APPROVE")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
                    >
                      <Check className="size-3.5" />
                      Duyệt
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleAction(item.id, "REJECT")}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                    >
                      <X className="size-3.5" />
                      Từ chối
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <ApprovalCelebrationModal
        data={celebration}
        onClose={() => setCelebration(null)}
      />
    </div>
  );
}
