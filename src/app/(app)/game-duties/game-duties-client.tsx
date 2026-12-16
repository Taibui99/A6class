"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Calendar, CheckCircle2, ExternalLink, Gamepad2, Plus, Radio, Trash2, Users, X, Zap } from "lucide-react";
import { PageHero } from "@/components/layout/page-hero";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormSelect } from "@/components/ui/form-select";

type DutyItem = {
  id: string;
  weekNumber: number;
  weekLabel: string;
  assignedNames: string;
  gameName: string;
  materials: string;
  description: string;
  status: string;
};

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  UPCOMING: { label: "Sắp diễn ra", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  PREPARING: { label: "Đang chuẩn bị", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  DONE: { label: "Đã hoàn thành", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

export function GameDutiesClient({
  initialDuties,
  teamNames,
  isTeacher,
}: {
  initialDuties: DutyItem[];
  teamNames: string[];
  isTeacher: boolean;
}) {
  const [duties, setDuties] = useState<DutyItem[]>(initialDuties);
  const [modalOpen, setModalOpen] = useState(false);
  const [weekNumber, setWeekNumber] = useState(1);
  const [assignedNames, setAssignedNames] = useState(teamNames[0] ?? "Tổ 1");
  const [gameName, setGameName] = useState("");
  const [materials, setMaterials] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("UPCOMING");
  const [saving, setSaving] = useState(false);

  const reload = async () => {
    const res = await fetch("/api/game-duties");
    const json = await res.json();
    if (json.duties) setDuties(json.duties);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameName.trim() || !assignedNames.trim()) return;
    try {
      setSaving(true);
      const res = await fetch("/api/game-duties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekNumber,
          weekLabel: `Tuần ${weekNumber}`,
          assignedNames,
          gameName,
          materials,
          description,
          status,
        }),
      });
      if (res.ok) {
        setModalOpen(false);
        setGameName("");
        setMaterials("");
        setDescription("");
        await reload();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDone = async (d: DutyItem) => {
    const next = d.status === "DONE" ? "UPCOMING" : "DONE";
    await fetch("/api/game-duties", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: d.id, status: next }),
    });
    await reload();
  };

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingDuty, setDeletingDuty] = useState(false);

  const handleDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmDeleteDuty = async () => {
    if (!confirmDeleteId) return;
    setDeletingDuty(true);
    try {
      await fetch(`/api/game-duties?id=${encodeURIComponent(confirmDeleteId)}`, { method: "DELETE" });
      setConfirmDeleteId(null);
      await reload();
    } finally {
      setDeletingDuty(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHero
        badge="🎮 TRÒ CHƠI & MINIGAME LỚP 12A6"
        title="Trung tâm Trò chơi & Minigame"
        subtitle="Gom toàn bộ minigame tương tác và lịch trực trò chơi sinh hoạt lớp hàng tuần vào một nơi."
      />

      {/* KHO MINIGAME TÍCH HỢP TRONG HỆ THỐNG */}
      <section className="rounded-3xl border border-rose-100 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Gamepad2 className="size-4 text-rose-500" />
            Kho Minigame trực tiếp
          </h2>
          <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600">
            4 chế độ chơi
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/p/new"
            className="group flex flex-col justify-between rounded-2xl border border-pink-200 bg-rose-50/40 p-4 shadow-2xs transition hover:border-rose-400 hover:bg-white hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-rose-100 px-2.5 py-1 text-[11px] font-black text-rose-700">
                  Ghép Cặp
                </span>
                <ExternalLink className="size-4 text-slate-400 group-hover:text-rose-600" />
              </div>
              <div className="mt-2.5 text-sm font-extrabold text-slate-900">Phòng Ghép Cặp</div>
              <p className="mt-1 text-xs text-slate-500">Tạo phòng chơi ghép cặp bằng link, cả lớp cùng tham gia.</p>
            </div>
          </Link>

          <Link
            href="/nhanh-nhu-chop"
            className="group flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-2xs transition hover:border-amber-400 hover:bg-white hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-800">
                  <Zap className="size-3" />
                  Đố Nhanh
                </span>
                <ExternalLink className="size-4 text-slate-400 group-hover:text-amber-600" />
              </div>
              <div className="mt-2.5 text-sm font-extrabold text-slate-900">Nhanh Như Chớp</div>
              <p className="mt-1 text-xs text-slate-500">Hỏi nhanh đáp gọn, khuấy động không khí đầu giờ sinh hoạt.</p>
            </div>
          </Link>

          <Link
            href="/minigame-20-10"
            className="group flex flex-col justify-between rounded-2xl border border-purple-200 bg-purple-50/40 p-4 shadow-2xs transition hover:border-purple-400 hover:bg-white hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-purple-100 px-2.5 py-1 text-[11px] font-black text-purple-800">
                  Sân Khấu
                </span>
                <ExternalLink className="size-4 text-slate-400 group-hover:text-purple-600" />
              </div>
              <div className="mt-2.5 text-sm font-extrabold text-slate-900">Trạm Gia Đình 20/10</div>
              <p className="mt-1 text-xs text-slate-500">Màn hình trình chiếu máy chiếu cho cả lớp cùng chơi.</p>
            </div>
          </Link>

          <Link
            href="/minigame-20-10/mc"
            className="group flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-2xs transition hover:border-emerald-400 hover:bg-white hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-800">
                  <Radio className="size-3" />
                  MC Remote
                </span>
                <ExternalLink className="size-4 text-slate-400 group-hover:text-emerald-600" />
              </div>
              <div className="mt-2.5 text-sm font-extrabold text-slate-900">Điều Khiển MC 20/10</div>
              <p className="mt-1 text-xs text-slate-500">Điều khiển chuyển câu hỏi trực tiếp từ điện thoại của MC.</p>
            </div>
          </Link>
        </div>
      </section>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-zinc-900">
            <Gamepad2 className="size-5 text-rose-500" />
            <span>Phân công tổ chức trò chơi hàng tuần</span>
          </h2>
          <p className="text-xs text-zinc-500">Lịch phân công các tổ/nhóm chuẩn bị trò chơi sinh hoạt lớp</p>
        </div>

        {isTeacher && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-rose-600"
          >
            <Plus className="size-4" />
            <span>Phân công tuần mới</span>
          </button>
        )}
      </div>

      {duties.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200/75 bg-white p-10 text-center shadow-[0_2px_10px_rgba(24,24,27,0.03)]">
          <Gamepad2 className="mx-auto mb-2 size-9 text-rose-300" />
          <div className="text-sm font-semibold text-zinc-700">Chưa có lịch phân công trò chơi nào</div>
          <p className="mt-1 text-xs text-zinc-400">
            {isTeacher ? 'Bấm "Phân công tuần mới" để giao nhiệm vụ cho Tổ hoặc nhóm học sinh.' : "GVCN chưa tạo lịch phân công."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {duties.map((d) => {
            const badge = STATUS_BADGE[d.status] ?? STATUS_BADGE.UPCOMING;
            return (
              <div
                key={d.id}
                className="flex flex-col justify-between gap-3 rounded-3xl border border-pink-100 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-xl bg-pink-50 px-2.5 py-1 text-xs font-black text-rose-600">
                      <Calendar className="size-3.5" />
                      <span>{d.weekLabel}</span>
                    </span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-[#173B82]">{d.gameName}</h3>

                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-pink-100 bg-[#FFF7FA] p-2.5 text-xs text-slate-700">
                    <Users className="mt-0.5 size-4 shrink-0 text-rose-500" />
                    <div>
                      <span className="text-slate-500">Phụ trách: </span>
                      <strong className="text-slate-900">{d.assignedNames}</strong>
                    </div>
                  </div>

                  {d.materials && (
                    <p className="mt-2 text-xs text-slate-600">
                      <strong>Đạo cụ / Chuẩn bị:</strong> {d.materials}
                    </p>
                  )}
                  {d.description && <p className="mt-1 text-xs text-slate-500">{d.description}</p>}
                </div>

                {isTeacher && (
                  <div className="flex items-center justify-between border-t border-pink-50 pt-3">
                    <button
                      onClick={() => handleToggleDone(d)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>{d.status === "DONE" ? "Mở lại" : "Đánh dấu đã xong"}</span>
                    </button>
                    <button
                      onClick={() => handleDelete(d.id)}
                      className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
            onClick={() => setModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-pink-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-pink-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">Phân công trò chơi hàng tuần</h3>
              <button onClick={() => setModalOpen(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Số tuần</label>
                  <input
                    type="number"
                    min={1}
                    max={53}
                    value={weekNumber}
                    onChange={(e) => setWeekNumber(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Trạng thái</label>
                  <FormSelect
                    value={status}
                    onChange={setStatus}
                    options={[
                      { value: "UPCOMING", label: "Sắp diễn ra" },
                      { value: "PREPARING", label: "Đang chuẩn bị" },
                      { value: "DONE", label: "Đã hoàn thành" },
                    ]}
                    ariaLabel="Trạng thái lịch trực"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Tên trò chơi *</label>
                <input
                  required
                  value={gameName}
                  onChange={(e) => setGameName(e.target.value)}
                  placeholder="Ví dụ: Đuổi hình bắt chữ, Đố vui kiến thức..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Tổ / Nhóm học sinh phụ trách *</label>
                <input
                  required
                  value={assignedNames}
                  onChange={(e) => setAssignedNames(e.target.value)}
                  placeholder="Ví dụ: Tổ 1 hoặc An, Bình..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
                {teamNames.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {teamNames.map((t) => (
                      <button
                        type="button"
                        key={t}
                        onClick={() => setAssignedNames(t)}
                        className="rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 hover:bg-pink-100"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Đạo cụ / Cần chuẩn bị</label>
                <input
                  value={materials}
                  onChange={(e) => setMaterials(e.target.value)}
                  placeholder="Ví dụ: Slide câu hỏi, phần thưởng nhỏ..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Ghi chú luật chơi</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#F43F5E] py-3 text-sm font-extrabold text-white shadow-md"
              >
                {saving ? "Đang lưu..." : "Lưu Phân Công"}
              </button>
            </form>
          </div>
        </div>,
          document.body
        )}

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Xóa lịch phân công"
        message="Bạn chắc chắn muốn xóa lịch phân công trò chơi này?"
        confirmLabel="Xóa lịch"
        danger
        busy={deletingDuty}
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => void confirmDeleteDuty()}
      />
    </div>
  );
}
