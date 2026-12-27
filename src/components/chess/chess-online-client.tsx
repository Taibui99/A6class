"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square, type PieceSymbol, type Color } from "chess.js";
import {
  ArrowLeft,
  Clock,
  Copy,
  Check,
  Flag,
  KeyRound,
  Loader2,
  Repeat2,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ChessBoard, type BoardTheme } from "./chess-board";
import { ChessPiece, type PieceKey } from "./chess-pieces";
import { playChessSound } from "./chess-sound";

type OnlineRoomState = {
  status: "WAITING" | "PLAYING" | "FINISHED";
  timeControl: string;
  fen: string;
  history: string[];
  lastMove: { from: string; to: string } | null;
  white: { id: string; name: string; avatarUrl: string | null };
  black: { id: string; name: string; avatarUrl: string | null } | null;
  whiteMs: number;
  blackMs: number;
  lastMoveAt: number | null;
  winner: "w" | "b" | "draw" | null;
  endReason: string | null;
};

export type OnlineRoom = { code: string; state: OnlineRoomState; updatedAt: string };

const PIECE_VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function computeCaptured(game: Chess) {
  const start: Record<Color, Record<string, number>> = {
    w: { p: 8, n: 2, b: 2, r: 2, q: 1 },
    b: { p: 8, n: 2, b: 2, r: 2, q: 1 },
  };
  for (const row of game.board()) {
    for (const sq of row) {
      if (!sq || sq.type === "k") continue;
      start[sq.color][sq.type] -= 1;
    }
  }
  const order = ["q", "r", "b", "n", "p"];
  const whiteCaptured: PieceKey[] = [];
  const blackCaptured: PieceKey[] = [];
  let whiteMat = 0;
  let blackMat = 0;
  for (const t of order) {
    for (let i = 0; i < Math.max(0, start.b[t]); i++) {
      whiteCaptured.push(`b${t.toUpperCase()}` as PieceKey);
      whiteMat += PIECE_VAL[t];
    }
    for (let i = 0; i < Math.max(0, start.w[t]); i++) {
      blackCaptured.push(`w${t.toUpperCase()}` as PieceKey);
      blackMat += PIECE_VAL[t];
    }
  }
  return { whiteCaptured, blackCaptured, whiteAdv: whiteMat - blackMat, blackAdv: blackMat - whiteMat };
}

export function ChessOnlineClient({
  timeControl,
  theme,
  initialRoom = null,
  initialRole = "w",
  onBack,
}: {
  timeControl: string;
  theme: BoardTheme;
  initialRoom?: OnlineRoom | null;
  initialRole?: Color;
  onBack: () => void;
}) {
  const [room, setRoom] = useState<OnlineRoom | null>(initialRoom);
  const [myRole, setMyRole] = useState<Color>(initialRole);
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [orientation, setOrientation] = useState<Color>(initialRole);
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square; color: Color } | null>(null);
  const [muted, setMuted] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const lastHistoryLenRef = useRef(0);

  const fenStr = room?.state?.fen;
  const game = useMemo(() => {
    const g = new Chess();
    if (fenStr) {
      try {
        g.load(fenStr);
      } catch {
        // ignore
      }
    }
    return g;
  }, [fenStr]);

  const legalTargets = useMemo(() => {
    const s = new Set<string>();
    if (!selected) return s;
    for (const m of game.moves({ square: selected, verbose: true })) s.add(m.to);
    return s;
  }, [game, selected]);

  const captured = useMemo(() => computeCaptured(game), [game]);

  const applyServerRoom = useCallback(
    (next: OnlineRoom, role?: Color) => {
      if (role) {
        setMyRole(role);
        setOrientation(role);
      }
      const nextLen = next.state.history?.length ?? 0;
      if (nextLen > lastHistoryLenRef.current) {
        lastHistoryLenRef.current = nextLen;
        if (next.state.status === "FINISHED") playChessSound("end", muted);
        else {
          const g = new Chess(next.state.fen);
          if (g.isCheck()) playChessSound("check", muted);
          else playChessSound("move", muted);
        }
      }
      setRoom(next);
    },
    [muted]
  );

  // Poll room state every 2s while waiting or playing
  useEffect(() => {
    if (!room?.code || room.state.status === "FINISHED") return;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/chess?code=${encodeURIComponent(room.code)}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.room) applyServerRoom(data.room);
      } catch {
        // ignore transient network errors
      }
    }, 2000);
    return () => window.clearInterval(id);
  }, [room?.code, room?.state?.status, applyServerRoom]);

  const callApi = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/chess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Có lỗi xảy ra, vui lòng thử lại.");
        return null;
      }
      if (data?.room) applyServerRoom(data.room, data.role);
      return data;
    } catch {
      setError("Không thể kết nối máy chủ.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const sendMove = async (from: Square, to: Square, promotion?: PieceSymbol) => {
    if (!room) return;
    setSelected(null);
    setPendingPromo(null);
    await callApi({ action: "move", code: room.code, from, to, promotion });
  };

  const handleSquareClick = (sq: Square) => {
    if (!room || room.state.status !== "PLAYING" || pendingPromo || busy) return;
    if (game.turn() !== myRole) return;
    const piece = game.get(sq);

    if (selected) {
      if (sq === selected) {
        setSelected(null);
        return;
      }
      if (legalTargets.has(sq)) {
        const promoMoves = game.moves({ square: selected, verbose: true }).filter((m) => m.to === sq && m.promotion);
        if (promoMoves.length > 0) {
          setPendingPromo({ from: selected, to: sq, color: game.turn() });
          return;
        }
        void sendMove(selected, sq);
        return;
      }
    }
    if (piece && piece.color === myRole) setSelected(sq);
    else setSelected(null);
  };

  const copyCode = async () => {
    if (!room?.code) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (!room) {
    return (
      <div className="anim-tab space-y-4">
        <div className="lotus-banner rounded-3xl p-5 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-1 text-[11px] font-bold">
                <Users className="size-3.5" />
                Đấu Online 12A6
              </span>
              <h2 className="mt-2 text-xl font-extrabold">Ghép trận cùng bạn lớp</h2>
              <p className="mt-0.5 text-xs text-white/90">
                Thể loại đang chọn: <strong>{timeControl === "0" ? "∞ Không giới hạn" : timeControl}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white/20 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/30"
            >
              <ArrowLeft className="size-3.5" />
              <span>Quay lại</span>
            </button>
          </div>
        </div>

        <div className="soft-card space-y-4 p-5">
          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void callApi({ action: "quick_match", timeControl })}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-black text-white shadow-md transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Zap className="size-4" />}
            <span>Ghép trận nhanh</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void callApi({ action: "create", timeControl })}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-pink-200 bg-pink-50 py-3 text-xs font-extrabold text-pink-600 transition hover:bg-pink-100 disabled:opacity-60"
          >
            <Swords className="size-4" />
            <span>Tạo phòng riêng (nhận mã mời bạn)</span>
          </button>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-extrabold text-slate-700">Vào phòng bằng mã</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="VD: A6X9K2"
                className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-bold tracking-widest text-slate-900 uppercase focus:border-sky-400 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                disabled={busy || joinCode.trim().length < 4}
                onClick={() => void callApi({ action: "join", code: joinCode })}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500 px-4 py-2.5 text-xs font-extrabold text-white transition hover:brightness-105 disabled:opacity-50"
              >
                <KeyRound className="size-3.5" />
                <span>Vào</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const st = room.state;
  const topColor: Color = orientation === "w" ? "b" : "w";
  const bottomColor: Color = orientation;

  const renderBar = (c: Color) => {
    const p = c === "w" ? st.white : st.black;
    const isTurn = st.status === "PLAYING" && game.turn() === c;
    const clockMs = c === "w" ? st.whiteMs : st.blackMs;
    const pieces = c === "w" ? captured.whiteCaptured : captured.blackCaptured;
    const adv = c === "w" ? captured.whiteAdv : captured.blackAdv;

    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-pink-100/80 bg-white/95 px-3 py-2 shadow-2xs">
        <div className="flex min-w-0 items-center gap-2.5">
          {p?.avatarUrl ? (
            <img src={p.avatarUrl} alt={p.name} className="size-9 shrink-0 rounded-xl object-cover ring-1 ring-pink-200" />
          ) : (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 to-sky-400 text-xs font-black text-white">
              {p ? p.name.slice(0, 1).toUpperCase() : "?"}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                {p ? p.name : "Đang chờ bạn cùng lớp..."}
              </p>
              {isTurn && <span className="inline-block size-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />}
            </div>
            <div className="mt-0.5 flex h-4 items-center gap-0.5">
              {pieces.slice(0, 10).map((pk, idx) => (
                <span key={`${pk}-${idx}`} className="size-3.5 shrink-0">
                  <ChessPiece piece={pk} />
                </span>
              ))}
              {adv > 0 && <span className="ml-1 text-[10px] font-extrabold text-slate-500">+{adv}</span>}
            </div>
          </div>
        </div>
        {st.timeControl !== "0" && (
          <div className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black tabular-nums ${isTurn ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"}`}>
            <Clock className="size-3" />
            <span>{formatClock(clockMs)}</span>
          </div>
        )}
      </div>
    );
  };

  const movePairs: { num: number; w: string; b?: string }[] = [];
  for (let i = 0; i < st.history.length; i += 2) {
    movePairs.push({ num: i / 2 + 1, w: st.history[i], b: st.history[i + 1] });
  }

  return (
    <div className="anim-tab grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:items-start">
      <div className="space-y-2.5">
        {st.status === "WAITING" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800">
            <span className="flex items-center gap-1.5">
              <Loader2 className="size-3.5 animate-spin" />
              Đang chờ đối thủ vào phòng...
            </span>
            <button
              type="button"
              onClick={() => void copyCode()}
              className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1 font-mono text-xs font-black text-slate-900 ring-1 ring-amber-200"
            >
              {room.code}
              {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
            </button>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
            {error}
          </p>
        )}

        {renderBar(topColor)}

        <ChessBoard
          game={game}
          orientation={orientation}
          theme={theme}
          selectedSquare={selected}
          legalTargets={legalTargets}
          lastMove={st.lastMove}
          hintMove={null}
          pendingPromotion={pendingPromo}
          disabled={st.status !== "PLAYING" || game.turn() !== myRole || busy}
          onSquareClick={handleSquareClick}
          onMove={(from, to) => {
            if (!room || room.state.status !== "PLAYING" || pendingPromo || busy) return;
            if (game.turn() !== myRole) return;
            const promoMoves = game
              .moves({ square: from, verbose: true })
              .filter((m) => m.to === to && m.promotion);
            if (promoMoves.length > 0) {
              setPendingPromo({ from, to, color: game.turn() });
              return;
            }
            void sendMove(from, to);
          }}
          onPickPromotion={(p) => {
            if (pendingPromo) void sendMove(pendingPromo.from, pendingPromo.to, p);
          }}
          onCancelPromotion={() => setPendingPromo(null)}
        />

        {renderBar(bottomColor)}

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === "w" ? "b" : "w"))}
            className="flex flex-col items-center gap-1 rounded-2xl border border-pink-100 bg-white py-2 text-[10px] font-bold text-slate-600"
          >
            <Repeat2 className="size-4" />
            <span>Lật bàn</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex flex-col items-center gap-1 rounded-2xl border border-pink-100 bg-white py-2 text-[10px] font-bold text-slate-600"
          >
            {muted ? <VolumeX className="size-4 text-rose-500" /> : <Volume2 className="size-4" />}
            <span>{muted ? "Tắt tiếng" : "Âm thanh"}</span>
          </button>
          <button
            type="button"
            disabled={st.status !== "PLAYING"}
            onClick={() => setConfirmResign(true)}
            className="flex flex-col items-center gap-1 rounded-2xl border border-rose-100 bg-rose-50/70 py-2 text-[10px] font-bold text-rose-600 disabled:opacity-40"
          >
            <Flag className="size-4" />
            <span>Đầu hàng</span>
          </button>
        </div>
      </div>

      <div className="soft-card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <Trophy className="size-4 text-amber-500" />
            Phòng #{room.code}
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-pink-100 bg-pink-50/60 px-2.5 py-1 text-[11px] font-bold text-pink-600"
          >
            Rời phòng
          </button>
        </div>

        <div className="max-h-[260px] min-h-[120px] overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/60 p-2">
          {movePairs.length === 0 ? (
            <p className="py-8 text-center text-xs font-medium text-slate-400">
              {st.status === "WAITING" ? "Gửi mã phòng cho bạn cùng lớp để bắt đầu!" : "Chờ nước đi đầu tiên..."}
            </p>
          ) : (
            <div className="space-y-1">
              {movePairs.map((pair) => (
                <div key={pair.num} className="grid grid-cols-[28px_1fr_1fr] items-center rounded-lg px-2 py-1 text-xs font-semibold odd:bg-white/80">
                  <span className="text-slate-400 tabular-nums">{pair.num}.</span>
                  <span className="font-mono text-slate-800">{pair.w}</span>
                  <span className="font-mono text-slate-600">{pair.b ?? ""}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {st.status === "FINISHED" && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center text-emerald-800">
            <p className="text-base font-black">
              {st.winner === "draw"
                ? "Hòa cờ!"
                : st.winner === myRole
                  ? "Bạn chiến thắng!"
                  : "Bạn đã thua!"}
            </p>
            <p className="mt-0.5 text-xs">{st.endReason}</p>
            <button
              type="button"
              onClick={() => setRoom(null)}
              className="mt-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white"
            >
              Chơi ván mới
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmResign}
        title="Đầu hàng ván cờ Online?"
        message="Bạn có chắc chắn muốn đầu hàng và nhường chiến thắng cho đối thủ?"
        confirmLabel="Đầu hàng"
        danger
        onConfirm={() => {
          setConfirmResign(false);
          void callApi({ action: "resign", code: room.code });
        }}
        onCancel={() => setConfirmResign(false)}
      />
    </div>
  );
}
