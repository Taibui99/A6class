"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square, type PieceSymbol, type Color } from "chess.js";
import {
  Bot,
  ChevronDown,
  Flag,
  KeyRound,
  Lightbulb,
  Loader2,
  Repeat2,
  RotateCcw,
  Swords,
  Trophy,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  ArrowLeft,
  Clock,
  Crown,
  Zap,
} from "lucide-react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ChessBoard, BOARD_THEMES, type BoardTheme } from "./chess-board";
import { ChessPiece, type PieceKey } from "./chess-pieces";
import { pickBestMove, type BotLevel } from "./chess-bot";
import { playChessSound } from "./chess-sound";
import { ChessOnlineClient, type OnlineRoom } from "./chess-online-client";

type GameMode = "online" | "bot" | "local";
type TimeControl =
  | "60+0"
  | "60+1"
  | "120+1"
  | "180+0"
  | "180+2"
  | "300+0"
  | "300+3"
  | "600+0"
  | "600+5"
  | "900+10"
  | "1800+0"
  | "1800+20"
  | "0";

type TimePreset = { value: TimeControl; label: string };

const TIME_GROUPS: { id: string; title: string; badgeCls: string; items: TimePreset[] }[] = [
  {
    id: "bullet",
    title: "Siêu chớp",
    badgeCls: "text-rose-600",
    items: [
      { value: "60+0", label: "1 phút" },
      { value: "60+1", label: "1 phút (+1s)" },
      { value: "120+1", label: "2 phút (+1s)" },
    ],
  },
  {
    id: "blitz",
    title: "Cờ chớp",
    badgeCls: "text-amber-600",
    items: [
      { value: "180+0", label: "3 phút" },
      { value: "180+2", label: "3 phút (+2s)" },
      { value: "300+0", label: "5 phút" },
      { value: "300+3", label: "5 phút (+3s)" },
    ],
  },
  {
    id: "rapid",
    title: "Cờ nhanh",
    badgeCls: "text-emerald-600",
    items: [
      { value: "600+0", label: "10 phút" },
      { value: "600+5", label: "10 phút (+5s)" },
      { value: "900+10", label: "15 phút (+10s)" },
    ],
  },
  {
    id: "classical",
    title: "Tiêu chuẩn & Tự do",
    badgeCls: "text-sky-600",
    items: [
      { value: "1800+0", label: "30 phút" },
      { value: "1800+20", label: "30 phút (+20s)" },
      { value: "0", label: "∞ Không giới hạn" },
    ],
  },
];

function parseTimeControl(tc: TimeControl): { baseMs: number; incMs: number } {
  if (tc === "0") return { baseMs: 0, incMs: 0 };
  const [baseStr, incStr] = tc.split("+");
  return {
    baseMs: (Number(baseStr) || 0) * 1000,
    incMs: (Number(incStr) || 0) * 1000,
  };
}

const BOT_LABELS: Record<BotLevel, { name: string; elo: string; desc: string }> = {
  easy: { name: "Bot Tập Sự", elo: "400", desc: "Chơi vui, dễ thắng" },
  medium: { name: "Bot Khá", elo: "900", desc: "Biết ăn quân & giữ tâm" },
  hard: { name: "Bot Cao Thủ", elo: "1400", desc: "Tính trước 2 nước đi" },
};

const PIECE_VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const STATS_KEY = "a6class_chess_stats_v1";

type Stats = { wins: number; draws: number; losses: number; streak: number };

function loadStats(): Stats {
  if (typeof window === "undefined") return { wins: 0, draws: 0, losses: 0, streak: 0 };
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return { wins: 0, draws: 0, losses: 0, streak: 0 };
    const p = JSON.parse(raw) as Partial<Stats>;
    return {
      wins: Number(p.wins) || 0,
      draws: Number(p.draws) || 0,
      losses: Number(p.losses) || 0,
      streak: Number(p.streak) || 0,
    };
  } catch {
    return { wins: 0, draws: 0, losses: 0, streak: 0 };
  }
}

function saveStats(s: Stats) {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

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
  const board = game.board();
  for (const row of board) {
    for (const sq of row) {
      if (!sq || sq.type === "k") continue;
      start[sq.color][sq.type] -= 1;
    }
  }
  const order = ["q", "r", "b", "n", "p"];
  const whiteCaptured: PieceKey[] = []; // black pieces captured by white
  const blackCaptured: PieceKey[] = []; // white pieces captured by black
  let whiteMat = 0;
  let blackMat = 0;

  for (const t of order) {
    const missingBlack = Math.max(0, start.b[t]);
    for (let i = 0; i < missingBlack; i++) {
      whiteCaptured.push(`b${t.toUpperCase()}` as PieceKey);
      whiteMat += PIECE_VAL[t];
    }
    const missingWhite = Math.max(0, start.w[t]);
    for (let i = 0; i < missingWhite; i++) {
      blackCaptured.push(`w${t.toUpperCase()}` as PieceKey);
      blackMat += PIECE_VAL[t];
    }
  }
  return {
    whiteCaptured,
    blackCaptured,
    whiteAdv: whiteMat - blackMat,
    blackAdv: blackMat - whiteMat,
  };
}

export function ChessGameClient({
  fullName,
  avatarUrl,
  onBack,
}: {
  fullName: string;
  avatarUrl: string | null;
  onBack?: () => void;
}) {
  const [screen, setScreen] = useState<"lobby" | "playing">("lobby");
  const [mode, setMode] = useState<GameMode>("online");
  const [botLevel, setBotLevel] = useState<BotLevel>("medium");
  const [timeControl, setTimeControl] = useState<TimeControl>("300+0");
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showJoinCode, setShowJoinCode] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoom | null>(null);
  const [onlineRole, setOnlineRole] = useState<Color>("w");
  const [theme, setTheme] = useState<BoardTheme>("green");
  const [pickColor, setPickColor] = useState<"w" | "b" | "random">("w");
  const [muted, setMuted] = useState(false);

  const [fen, setFen] = useState(() => new Chess().fen());
  const [playerColor, setPlayerColor] = useState<Color>("w");
  const [orientation, setOrientation] = useState<Color>("w");
  const [selected, setSelected] = useState<Square | null>(null);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [hintMove, setHintMove] = useState<{ from: string; to: string } | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{
    from: Square;
    to: Square;
    color: Color;
  } | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [whiteMs, setWhiteMs] = useState(300_000);
  const [blackMs, setBlackMs] = useState(300_000);
  const [result, setResult] = useState<{ title: string; subtitle: string; outcome: "win" | "draw" | "loss" } | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const [botThinking, setBotThinking] = useState(false);
  const [stats, setStats] = useState<Stats>(() => loadStats());

  const gameRef = useRef(new Chess());
  const recordedRef = useRef(false);

  const game = useMemo(() => {
    const g = new Chess();
    try {
      g.load(fen);
    } catch {
      // ignore
    }
    return g;
  }, [fen]);

  const legalTargets = useMemo(() => {
    const s = new Set<string>();
    if (!selected) return s;
    const moves = game.moves({ square: selected, verbose: true });
    for (const m of moves) s.add(m.to);
    return s;
  }, [game, selected]);

  const captured = useMemo(() => computeCaptured(game), [game]);

  const finishGame = useCallback(
    (title: string, subtitle: string, outcome: "win" | "draw" | "loss") => {
      if (recordedRef.current) return;
      recordedRef.current = true;
      setResult({ title, subtitle, outcome });
      playChessSound("end", muted);
      if (mode === "bot") {
        setStats((prev) => {
          const next: Stats = {
            wins: prev.wins + (outcome === "win" ? 1 : 0),
            draws: prev.draws + (outcome === "draw" ? 1 : 0),
            losses: prev.losses + (outcome === "loss" ? 1 : 0),
            streak: outcome === "win" ? prev.streak + 1 : 0,
          };
          saveStats(next);
          return next;
        });
      }
    },
    [mode, muted]
  );

  const evaluateGameEnd = useCallback(
    (g: Chess) => {
      if (g.isCheckmate()) {
        const loser = g.turn();
        const winner: Color = loser === "w" ? "b" : "w";
        const winnerLabel = winner === "w" ? "Trắng" : "Đen";
        if (mode === "bot") {
          const won = winner === playerColor;
          finishGame(
            won ? "Chiến thắng! Chiếu bí!" : "Thua rồi! Bị chiếu bí",
            `Bên ${winnerLabel} chiếu bí đối thủ.`,
            won ? "win" : "loss"
          );
        } else {
          finishGame(`Bên ${winnerLabel} thắng!`, "Chiếu bí trên bàn cờ.", "win");
        }
        return true;
      }
      if (g.isStalemate()) {
        finishGame("Hòa cờ!", "Hết nước đi hợp lệ (Stalemate).", "draw");
        return true;
      }
      if (g.isDraw() || g.isInsufficientMaterial() || g.isThreefoldRepetition()) {
        finishGame("Hòa cờ!", "Không đủ lực lượng hoặc lặp lại thế cờ.", "draw");
        return true;
      }
      return false;
    },
    [finishGame, mode, playerColor]
  );

  const startNewGame = useCallback(() => {
    const resolvedColor: Color =
      mode === "local"
        ? "w"
        : pickColor === "random"
          ? Math.random() < 0.5
            ? "w"
            : "b"
          : pickColor;
    const { baseMs } = parseTimeControl(timeControl);
    const fresh = new Chess();
    gameRef.current = fresh;
    recordedRef.current = false;
    setFen(fresh.fen());
    setPlayerColor(resolvedColor);
    setOrientation(resolvedColor);
    setSelected(null);
    setLastMove(null);
    setHintMove(null);
    setPendingPromo(null);
    setHistory([]);
    setWhiteMs(baseMs);
    setBlackMs(baseMs);
    setResult(null);
    setBotThinking(false);
    setScreen("playing");
  }, [mode, pickColor, timeControl]);

  // Execute a validated move on gameRef
  const applyMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const g = gameRef.current;
      try {
        const mv = g.move({ from, to, promotion });
        if (!mv) return false;
        const { incMs } = parseTimeControl(timeControl);
        if (incMs > 0) {
          if (mv.color === "w") setWhiteMs((prev) => prev + incMs);
          else setBlackMs((prev) => prev + incMs);
        }
        setFen(g.fen());
        setLastMove({ from: mv.from, to: mv.to });
        setSelected(null);
        setHintMove(null);
        setPendingPromo(null);
        setHistory(g.history());

        if (g.isCheck()) playChessSound("check", muted);
        else if (mv.promotion) playChessSound("promote", muted);
        else if (mv.san.includes("O-O")) playChessSound("castle", muted);
        else if (mv.captured) playChessSound("capture", muted);
        else playChessSound("move", muted);

        evaluateGameEnd(g);
        return true;
      } catch {
        return false;
      }
    },
    [evaluateGameEnd, muted, timeControl]
  );

  // Clock countdown
  useEffect(() => {
    if (screen !== "playing" || result || timeControl === "0") return;
    if (history.length === 0) return; // Clock starts after first move like Chess.com
    const id = window.setInterval(() => {
      const turn = gameRef.current.turn();
      if (turn === "w") {
        setWhiteMs((prev) => {
          const next = Math.max(0, prev - 200);
          if (next === 0) {
            finishGame(
              mode === "bot" && playerColor === "w" ? "Hết giờ!" : "Bên Đen thắng!",
              "Bên Trắng đã hết thời gian.",
              mode === "bot" && playerColor === "w" ? "loss" : "win"
            );
          }
          return next;
        });
      } else {
        setBlackMs((prev) => {
          const next = Math.max(0, prev - 200);
          if (next === 0) {
            finishGame(
              mode === "bot" && playerColor === "b" ? "Hết giờ!" : "Bên Trắng thắng!",
              "Bên Đen đã hết thời gian.",
              mode === "bot" && playerColor === "b" ? "loss" : "win"
            );
          }
          return next;
        });
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [screen, result, timeControl, history.length, finishGame, mode, playerColor]);

  // Bot move trigger
  useEffect(() => {
    if (screen !== "playing" || mode !== "bot" || result) return;
    if (gameRef.current.turn() === playerColor) return;
    if (gameRef.current.isGameOver()) return;

    setBotThinking(true);
    const delay = botLevel === "easy" ? 280 : botLevel === "medium" ? 360 : 440;
    const t = window.setTimeout(() => {
      const best = pickBestMove(gameRef.current.fen(), botLevel);
      if (best) {
        applyMove(best.from as Square, best.to as Square, best.promotion as PieceSymbol | undefined);
      }
      setBotThinking(false);
    }, delay);

    return () => window.clearTimeout(t);
  }, [fen, screen, mode, playerColor, botLevel, result, applyMove]);

  const handleSquareClick = (sq: Square) => {
    if (result || pendingPromo) return;
    if (mode === "bot" && (botThinking || gameRef.current.turn() !== playerColor)) return;

    const g = gameRef.current;
    const piece = g.get(sq);

    if (selected) {
      if (sq === selected) {
        setSelected(null);
        return;
      }
      if (legalTargets.has(sq)) {
        const moves = g.moves({ square: selected, verbose: true });
        const promoMoves = moves.filter((m) => m.to === sq && m.promotion);
        if (promoMoves.length > 0) {
          setPendingPromo({ from: selected, to: sq, color: g.turn() });
          return;
        }
        applyMove(selected, sq);
        return;
      }
    }

    if (piece && piece.color === g.turn()) {
      setSelected(sq);
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (result || history.length === 0) return;
    const g = gameRef.current;
    g.undo();
    if (mode === "bot" && g.turn() !== playerColor && g.history().length > 0) {
      g.undo();
    }
    const h = g.history({ verbose: true });
    const last = h[h.length - 1];
    setFen(g.fen());
    setHistory(g.history());
    setLastMove(last ? { from: last.from, to: last.to } : null);
    setSelected(null);
    setHintMove(null);
  };

  const handleHint = () => {
    if (result || botThinking) return;
    const best = pickBestMove(gameRef.current.fen(), "medium");
    if (best) {
      setHintMove({ from: best.from, to: best.to });
      setSelected(best.from as Square);
    }
  };

  // Group SAN history into move pairs
  const movePairs: { num: number; w: string; b?: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    movePairs.push({ num: i / 2 + 1, w: history[i], b: history[i + 1] });
  }

  // Top/bottom player info based on orientation
  const topColor: Color = orientation === "w" ? "b" : "w";
  const bottomColor: Color = orientation;

  const renderPlayerBar = (color: Color) => {
    const isMe = mode === "local" ? color === "w" : color === playerColor;
    const label =
      mode === "local"
        ? color === "w"
          ? "Người chơi Trắng"
          : "Người chơi Đen"
        : isMe
          ? fullName
          : `${BOT_LABELS[botLevel].name} (${BOT_LABELS[botLevel].elo})`;
    const isTurn = game.turn() === color && !result;
    const clockMs = color === "w" ? whiteMs : blackMs;
    const pieces = color === "w" ? captured.whiteCaptured : captured.blackCaptured;
    const adv = color === "w" ? captured.whiteAdv : captured.blackAdv;

    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-pink-100/80 bg-white/95 px-3 py-2 shadow-2xs">
        <div className="flex min-w-0 items-center gap-2.5">
          {isMe && avatarUrl ? (
            <img
              src={avatarUrl}
              alt={label}
              className="size-9 shrink-0 rounded-xl object-cover ring-1 ring-pink-200"
            />
          ) : (
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs ${
                isMe
                  ? "bg-gradient-to-br from-pink-400 to-rose-400"
                  : "bg-gradient-to-br from-slate-700 to-slate-900"
              }`}
            >
              {isMe ? <Crown className="size-4" /> : <Bot className="size-4" />}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                {label}
              </p>
              {isTurn && (
                <span className="inline-block size-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />
              )}
            </div>
            <div className="mt-0.5 flex h-4 items-center gap-0.5">
              {pieces.slice(0, 10).map((pk, idx) => (
                <span key={`${pk}-${idx}`} className="size-3.5 shrink-0">
                  <ChessPiece piece={pk} />
                </span>
              ))}
              {adv > 0 && (
                <span className="ml-1 text-[10px] font-extrabold text-slate-500">
                  +{adv}
                </span>
              )}
            </div>
          </div>
        </div>

        {timeControl !== "0" && (
          <div
            className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black tabular-nums ${
              isTurn
                ? clockMs < 20_000
                  ? "bg-rose-500 text-white"
                  : "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <Clock className="size-3" />
            <span>{formatClock(clockMs)}</span>
          </div>
        )}
      </div>
    );
  };

  const launchOnline = async (payload: Record<string, unknown>) => {
    setOnlineBusy(true);
    setOnlineError(null);
    try {
      const res = await fetch("/api/chess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setOnlineError(data?.error || "Không thể vào phòng, thử lại nhé.");
        return;
      }
      if (data?.room) {
        setOnlineRoom(data.room);
        setOnlineRole((data.role as Color) ?? "w");
        setScreen("playing");
      }
    } catch {
      setOnlineError("Lỗi kết nối máy chủ.");
    } finally {
      setOnlineBusy(false);
    }
  };

  const activeTimeGroup = TIME_GROUPS.find((g) => g.items.some((i) => i.value === timeControl));
  const activeTimeLabel =
    TIME_GROUPS.flatMap((g) => g.items).find((i) => i.value === timeControl)?.label ?? timeControl;

  if (screen === "lobby") {
    return (
      <div className="anim-tab mx-auto max-w-xl space-y-3.5">
        {/* Compact Header */}
        <div className="lotus-banner flex items-center justify-between gap-3 rounded-3xl px-4 py-3.5 text-white shadow-sm sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/25">
              <Swords className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold tracking-tight sm:text-xl">
                Cờ Vua 12A6
              </h1>
              <p className="text-[11px] font-bold text-white/90">
                Thắng {stats.wins} · Hòa {stats.draws} · Thua {stats.losses}
              </p>
            </div>
          </div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-white/20 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/30"
            >
              <ArrowLeft className="size-3.5" />
              <span>Quay lại</span>
            </button>
          )}
        </div>

        {/* Single Clean Play Card (Chess.com style) */}
        <div className="soft-card space-y-4 p-4 sm:p-5">
          {/* 3 Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1">
            {[
              { id: "online" as const, label: "Đấu Online", icon: Zap },
              { id: "bot" as const, label: "Đấu Bot", icon: Bot },
              { id: "local" as const, label: "2 Người", icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setOnlineError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon className={`size-3.5 ${active ? "text-emerald-600" : ""}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Time Control Pill (1 row, expands only on click) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowTimePicker((v) => !v)}
                className="flex flex-1 items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs font-extrabold text-slate-800 transition hover:bg-slate-100"
              >
                <span className="flex items-center gap-2">
                  <Clock className="size-4 text-amber-500" />
                  <span>{activeTimeLabel}</span>
                  <span className="font-semibold text-slate-400">
                    · {activeTimeGroup?.title.split(" (")[0]}
                  </span>
                </span>
                <ChevronDown
                  className={`size-4 text-slate-400 transition-transform ${
                    showTimePicker ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Compact Board Theme Dots */}
              <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50/80 px-2.5 py-2">
                {(Object.keys(BOARD_THEMES) as BoardTheme[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    title={BOARD_THEMES[t].label}
                    aria-label={BOARD_THEMES[t].label}
                    onClick={() => setTheme(t)}
                    style={{ backgroundColor: BOARD_THEMES[t].dark }}
                    className={`size-5 rounded-full border-2 transition ${
                      theme === t ? "scale-110 border-slate-900" : "border-white opacity-70 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
            </div>

            {showTimePicker && (
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
                {TIME_GROUPS.map((group) => (
                  <div key={group.id} className="space-y-1">
                    <p className={`text-[10px] font-extrabold uppercase ${group.badgeCls}`}>
                      {group.title}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {group.items.map((t) => (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => {
                            setTimeControl(t.value);
                            setShowTimePicker(false);
                          }}
                          className={`rounded-xl border py-1.5 text-xs font-extrabold transition ${
                            timeControl === t.value
                              ? "border-amber-400 bg-amber-50 text-amber-800"
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mode-specific compact controls */}
          {mode === "online" && (
            <div className="space-y-2.5">
              {onlineError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
                  {onlineError}
                </p>
              )}

              <button
                type="button"
                disabled={onlineBusy}
                onClick={() => void launchOnline({ action: "quick_match", timeControl })}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-black text-white shadow-md transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                {onlineBusy ? <Loader2 className="size-4 animate-spin" /> : <Zap className="size-4" />}
                <span>Ghép trận nhanh</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={onlineBusy}
                  onClick={() => void launchOnline({ action: "create", timeControl })}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-pink-200 bg-pink-50/70 py-2.5 text-xs font-extrabold text-pink-600 transition hover:bg-pink-100 disabled:opacity-60"
                >
                  <Swords className="size-3.5" />
                  <span>Tạo phòng riêng</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowJoinCode((v) => !v)}
                  className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-extrabold transition ${
                    showJoinCode
                      ? "border-sky-400 bg-sky-50 text-sky-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <KeyRound className="size-3.5" />
                  <span>Nhập mã phòng</span>
                </button>
              </div>

              {showJoinCode && (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    placeholder="Nhập mã 6 ký tự..."
                    className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm font-bold tracking-widest text-slate-900 uppercase focus:border-sky-400 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={onlineBusy || joinCode.trim().length < 4}
                    onClick={() => void launchOnline({ action: "join", code: joinCode })}
                    className="rounded-2xl bg-sky-500 px-4 py-2 text-xs font-extrabold text-white transition hover:brightness-105 disabled:opacity-50"
                  >
                    Vào
                  </button>
                </div>
              )}
            </div>
          )}

          {mode === "bot" && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {(["easy", "medium", "hard"] as BotLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setBotLevel(lvl)}
                    className={`rounded-2xl border py-2 text-center transition ${
                      botLevel === lvl
                        ? "border-pink-400 bg-pink-50 text-pink-700 shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-extrabold">{BOT_LABELS[lvl].name.replace("Bot ", "")}</p>
                    <p className="text-[10px] font-bold text-slate-400">Elo {BOT_LABELS[lvl].elo}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { v: "w" as const, l: "Quân Trắng" },
                  { v: "b" as const, l: "Quân Đen" },
                  { v: "random" as const, l: "Ngẫu nhiên" },
                ].map((c) => (
                  <button
                    key={c.v}
                    type="button"
                    onClick={() => setPickColor(c.v)}
                    className={`rounded-xl border py-1.5 text-[11px] font-bold transition ${
                      pickColor === c.v
                        ? "border-sky-400 bg-sky-50 text-sky-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {c.l}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={startNewGame}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-black text-white shadow-md transition hover:brightness-105 active:scale-[0.98]"
              >
                <Bot className="size-4" />
                <span>Chơi với Bot</span>
              </button>
            </div>
          )}

          {mode === "local" && (
            <button
              type="button"
              onClick={startNewGame}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-black text-white shadow-md transition hover:brightness-105 active:scale-[0.98]"
            >
              <Users className="size-4" />
              <span>Bắt đầu 2 người cùng máy</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (mode === "online") {
    return (
      <ChessOnlineClient
        timeControl={timeControl}
        theme={theme}
        initialRoom={onlineRoom}
        initialRole={onlineRole}
        onBack={() => {
          setOnlineRoom(null);
          setScreen("lobby");
        }}
      />
    );
  }

  return (
    <div className="anim-tab grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:items-start">
      {/* Board Column */}
      <div className="space-y-2.5">
        {renderPlayerBar(topColor)}

        <ChessBoard
          game={game}
          orientation={orientation}
          theme={theme}
          selectedSquare={selected}
          legalTargets={legalTargets}
          lastMove={lastMove}
          hintMove={hintMove}
          pendingPromotion={pendingPromo}
          disabled={Boolean(result) || (mode === "bot" && botThinking)}
          onSquareClick={handleSquareClick}
          onPickPromotion={(p) => {
            if (pendingPromo) applyMove(pendingPromo.from, pendingPromo.to, p);
          }}
          onCancelPromotion={() => setPendingPromo(null)}
        />

        {renderPlayerBar(bottomColor)}

        {/* Quick controls */}
        <div className="grid grid-cols-5 gap-1.5">
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === "w" ? "b" : "w"))}
            className="flex flex-col items-center gap-1 rounded-2xl border border-pink-100 bg-white py-2 text-[10px] font-bold text-slate-600 transition hover:bg-pink-50 active:scale-95"
          >
            <Repeat2 className="size-4" />
            <span>Lật bàn</span>
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0 || Boolean(result)}
            className="flex flex-col items-center gap-1 rounded-2xl border border-pink-100 bg-white py-2 text-[10px] font-bold text-slate-600 transition hover:bg-pink-50 active:scale-95 disabled:opacity-40"
          >
            <Undo2 className="size-4" />
            <span>Đi lại</span>
          </button>
          <button
            type="button"
            onClick={handleHint}
            disabled={Boolean(result) || botThinking}
            className="flex flex-col items-center gap-1 rounded-2xl border border-pink-100 bg-white py-2 text-[10px] font-bold text-sky-600 transition hover:bg-sky-50 active:scale-95 disabled:opacity-40"
          >
            <Lightbulb className="size-4" />
            <span>Gợi ý</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex flex-col items-center gap-1 rounded-2xl border border-pink-100 bg-white py-2 text-[10px] font-bold text-slate-600 transition hover:bg-pink-50 active:scale-95"
          >
            {muted ? <VolumeX className="size-4 text-rose-500" /> : <Volume2 className="size-4" />}
            <span>{muted ? "Tắt tiếng" : "Âm thanh"}</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmResign(true)}
            disabled={Boolean(result)}
            className="flex flex-col items-center gap-1 rounded-2xl border border-rose-100 bg-rose-50/70 py-2 text-[10px] font-bold text-rose-600 transition hover:bg-rose-100 active:scale-95 disabled:opacity-40"
          >
            <Flag className="size-4" />
            <span>Đầu hàng</span>
          </button>
        </div>
      </div>

      {/* Side Panel: Move History & Actions */}
      <div className="soft-card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <Trophy className="size-4 text-amber-500" />
            Lịch sử nước đi
          </h2>
          <button
            type="button"
            onClick={() => setScreen("lobby")}
            className="rounded-xl border border-pink-100 bg-pink-50/60 px-2.5 py-1 text-[11px] font-bold text-pink-600 hover:bg-pink-100"
          >
            Cài đặt ván
          </button>
        </div>

        <div className="max-h-[280px] min-h-[120px] overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/60 p-2">
          {movePairs.length === 0 ? (
            <p className="py-8 text-center text-xs font-medium text-slate-400">
              {botThinking ? "Bot đang suy nghĩ..." : "Chạm vào quân cờ để đi nước đầu tiên!"}
            </p>
          ) : (
            <div className="space-y-1">
              {movePairs.map((pair) => (
                <div
                  key={pair.num}
                  className="grid grid-cols-[28px_1fr_1fr] items-center rounded-lg px-2 py-1 text-xs font-semibold odd:bg-white/80"
                >
                  <span className="text-slate-400 tabular-nums">{pair.num}.</span>
                  <span className="font-mono text-slate-800">{pair.w}</span>
                  <span className="font-mono text-slate-600">{pair.b ?? ""}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {result && (
          <div
            className={`rounded-2xl border p-4 text-center ${
              result.outcome === "win"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : result.outcome === "draw"
                  ? "border-sky-200 bg-sky-50 text-sky-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <p className="text-base font-black">{result.title}</p>
            <p className="mt-0.5 text-xs opacity-85">{result.subtitle}</p>
            <div className="mt-3 flex justify-center gap-2">
              <button
                type="button"
                onClick={startNewGame}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white transition hover:brightness-110"
              >
                <RotateCcw className="size-3.5" />
                <span>Chơi lại</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen("lobby")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-current/20 bg-white px-4 py-2 text-xs font-extrabold"
              >
                <span>Đổi chế độ</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmResign}
        title="Đầu hàng ván cờ?"
        message="Bạn có chắc chắn muốn đầu hàng và kết thúc ván cờ hiện tại không?"
        confirmLabel="Đầu hàng"
        danger
        onConfirm={() => {
          setConfirmResign(false);
          finishGame("Đã đầu hàng", "Ván đấu kết thúc.", "loss");
        }}
        onCancel={() => setConfirmResign(false)}
      />
    </div>
  );
}
