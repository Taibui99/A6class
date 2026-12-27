"use client";

import React, { useRef, useState } from "react";
import { Chess, type Square, type PieceSymbol, type Color } from "chess.js";
import { ChessPiece, type PieceKey } from "./chess-pieces";

export type BoardTheme = "green" | "lotus" | "wood";

export const BOARD_THEMES: Record<
  BoardTheme,
  {
    label: string;
    light: string;
    dark: string;
    lastMoveLight: string;
    lastMoveDark: string;
    coordLight: string;
    coordDark: string;
  }
> = {
  green: {
    label: "Chess.com Xanh",
    light: "#EBECD0",
    dark: "#739552",
    lastMoveLight: "#F5F682",
    lastMoveDark: "#B9CA43",
    coordLight: "#739552",
    coordDark: "#EBECD0",
  },
  lotus: {
    label: "Hồng Phấn 12A6",
    light: "#FFF1F5",
    dark: "#E98CB5",
    lastMoveLight: "#FDE68A",
    lastMoveDark: "#F472B6",
    coordLight: "#BE185D",
    coordDark: "#FFFFFF",
  },
  wood: {
    label: "Gỗ Cổ Điển",
    light: "#F0D9B5",
    dark: "#B58863",
    lastMoveLight: "#F7EC74",
    lastMoveDark: "#DAC34B",
    coordLight: "#B58863",
    coordDark: "#F0D9B5",
  },
};

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

type DragState = {
  from: Square;
  pieceKey: PieceKey;
  x: number;
  y: number;
  moved: boolean;
  startX: number;
  startY: number;
  squareSize: number;
  hoverSq: Square | null;
};

export function ChessBoard({
  game,
  orientation = "w",
  theme = "green",
  selectedSquare,
  legalTargets,
  lastMove,
  hintMove,
  pendingPromotion,
  disabled = false,
  onSquareClick,
  onPickPromotion,
  onCancelPromotion,
}: {
  game: Chess;
  orientation?: Color;
  theme?: BoardTheme;
  selectedSquare: Square | null;
  legalTargets: Set<string>;
  lastMove: { from: string; to: string } | null;
  hintMove: { from: string; to: string } | null;
  pendingPromotion: { from: Square; to: Square; color: Color } | null;
  disabled?: boolean;
  onSquareClick: (sq: Square) => void;
  onPickPromotion: (piece: PieceSymbol) => void;
  onCancelPromotion: () => void;
}) {
  const palette = BOARD_THEMES[theme];
  const board = game.board();
  const inCheck = game.isCheck();
  const checkColor = game.turn();

  const boardRef = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const skipClickRef = useRef(false);

  const ranks = orientation === "w" ? RANKS : [...RANKS].reverse();
  const files = orientation === "w" ? FILES : [...FILES].reverse();

  const pointToSquare = (clientX: number, clientY: number): Square | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const rx = clientX - rect.left;
    const ry = clientY - rect.top;
    if (rx < 0 || ry < 0 || rx >= rect.width || ry >= rect.height) return null;
    const fIdx = Math.floor((rx / rect.width) * 8);
    const rIdx = Math.floor((ry / rect.height) * 8);
    const file = files[fIdx];
    const rank = ranks[rIdx];
    if (!file || !rank) return null;
    return `${file}${rank}` as Square;
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    sq: Square,
    pieceKey: PieceKey | null,
    pieceColor: Color | null
  ) => {
    if (disabled || !pieceKey || pieceColor !== game.turn()) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    const el = boardRef.current;
    const rect = el?.getBoundingClientRect();
    if (!rect) return;

    e.currentTarget.setPointerCapture?.(e.pointerId);

    // Select immediately so legal move dots show while dragging
    if (selectedSquare !== sq) {
      onSquareClick(sq);
    }

    setDrag({
      from: sq,
      pieceKey,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      squareSize: rect.width / 8,
      hoverSq: sq,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const moved = drag.moved || Math.hypot(dx, dy) > 6;
    const hoverSq = pointToSquare(e.clientX, e.clientY);
    setDrag((prev) =>
      prev
        ? {
            ...prev,
            x: e.clientX,
            y: e.clientY,
            moved,
            hoverSq,
          }
        : null
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const targetSq = pointToSquare(e.clientX, e.clientY);
    const wasMoved = drag.moved;
    const fromSq = drag.from;
    setDrag(null);

    if (wasMoved && targetSq && targetSq !== fromSq) {
      skipClickRef.current = true;
      window.setTimeout(() => {
        skipClickRef.current = false;
      }, 60);
      onSquareClick(targetSq);
    } else if (wasMoved) {
      skipClickRef.current = true;
      window.setTimeout(() => {
        skipClickRef.current = false;
      }, 60);
    }
  };

  return (
    <div
      ref={boardRef}
      className="relative mx-auto aspect-square w-full max-w-[460px] touch-none select-none overflow-hidden rounded-2xl shadow-lg ring-1 ring-slate-900/10"
    >
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {ranks.map((rank, rIdx) =>
          files.map((file, fIdx) => {
            const sq = `${file}${rank}` as Square;
            const boardRow = 8 - Number(rank);
            const boardCol = FILES.indexOf(file);
            const piece = board[boardRow]?.[boardCol] ?? null;

            const isLight = (boardRow + boardCol) % 2 === 0;
            const isSelected = selectedSquare === sq;
            const isLast = lastMove?.from === sq || lastMove?.to === sq;
            const isHint = hintMove?.from === sq || hintMove?.to === sq;
            const isTarget = legalTargets.has(sq);
            const isHoverDrag = drag?.moved && drag.hoverSq === sq;
            const isDraggingSource = drag?.moved && drag.from === sq;
            const isCheckKing = inCheck && piece?.type === "k" && piece.color === checkColor;

            let bg = isLight ? palette.light : palette.dark;
            if (isLast) bg = isLight ? palette.lastMoveLight : palette.lastMoveDark;
            if (isSelected) bg = isLight ? "#F6F669" : "#BACA2B";

            const pieceKey: PieceKey | null = piece
              ? (`${piece.color}${piece.type.toUpperCase()}` as PieceKey)
              : null;

            return (
              <button
                key={sq}
                type="button"
                disabled={disabled}
                onPointerDown={(e) =>
                  handlePointerDown(e, sq, pieceKey, piece ? piece.color : null)
                }
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => setDrag(null)}
                onClick={() => {
                  if (skipClickRef.current) return;
                  onSquareClick(sq);
                }}
                aria-label={`Ô ${sq}`}
                style={{ backgroundColor: bg }}
                className="no-glass relative flex h-full w-full cursor-pointer items-center justify-center p-[6%] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 disabled:cursor-default"
              >
                {/* Hover ring while dragging a piece over this square */}
                {isHoverDrag && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 ring-4 ring-inset ring-white/80"
                  />
                )}

                {/* Check red radial glow */}
                {isCheckKing && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(239,68,68,0.88) 0%, rgba(220,38,38,0.45) 55%, transparent 78%)",
                    }}
                  />
                )}

                {/* Hint outline */}
                {isHint && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[4%] rounded-md ring-2 ring-sky-500"
                  />
                )}

                {/* Piece */}
                {pieceKey && (
                  <span
                    className={`pointer-events-none relative z-10 h-full w-full transition-opacity duration-75 ${
                      isDraggingSource ? "opacity-25" : "opacity-100"
                    }`}
                  >
                    <ChessPiece piece={pieceKey} />
                  </span>
                )}

                {/* Legal move dot / capture ring */}
                {isTarget && !piece && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute z-20 h-[28%] w-[28%] rounded-full bg-slate-900/22"
                  />
                )}
                {isTarget && piece && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[5%] z-20 rounded-full border-[4px] border-slate-900/24 sm:border-[5px]"
                  />
                )}

                {/* Rank coordinate */}
                {fIdx === 0 && (
                  <span
                    aria-hidden="true"
                    style={{ color: isLight ? palette.coordLight : palette.coordDark }}
                    className="pointer-events-none absolute top-[4%] left-[6%] text-[9px] font-bold leading-none sm:text-[10px]"
                  >
                    {rank}
                  </span>
                )}

                {/* File coordinate */}
                {rIdx === 7 && (
                  <span
                    aria-hidden="true"
                    style={{ color: isLight ? palette.coordLight : palette.coordDark }}
                    className="pointer-events-none absolute right-[6%] bottom-[4%] text-[9px] font-bold leading-none sm:text-[10px]"
                  >
                    {file}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Floating Dragged Piece (GPU translate3d, zero lag!) */}
      {drag && drag.moved && (
        <div
          aria-hidden="true"
          style={{
            width: `${drag.squareSize}px`,
            height: `${drag.squareSize}px`,
            transform: `translate3d(${drag.x - drag.squareSize / 2}px, ${
              drag.y - drag.squareSize / 2
            }px, 0) scale(1.22)`,
          }}
          className="pointer-events-none fixed top-0 left-0 z-[150] drop-shadow-[0_12px_18px_rgba(0,0,0,0.35)] will-change-transform"
        >
          <ChessPiece piece={drag.pieceKey} />
        </div>
      )}

      {/* Promotion Picker Modal */}
      {pendingPromotion && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={onCancelPromotion}
        >
          <div
            className="rounded-3xl border border-pink-100 bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-3 text-center text-xs font-extrabold text-slate-800">
              Chọn quân phong cấp
            </p>
            <div className="flex items-center gap-2">
              {(["q", "r", "b", "n"] as PieceSymbol[]).map((p) => {
                const key = `${pendingPromotion.color}${p.toUpperCase()}` as PieceKey;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onPickPromotion(p)}
                    className="flex size-14 items-center justify-center rounded-2xl border border-pink-100 bg-pink-50/50 p-1.5 transition hover:scale-105 hover:bg-pink-100 active:scale-95"
                  >
                    <ChessPiece piece={key} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
