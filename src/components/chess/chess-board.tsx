"use client";

import React from "react";
import { Chess, type Square, type PieceSymbol, type Color } from "chess.js";
import { ChessPiece, type PieceKey } from "./chess-pieces";

export type BoardTheme = "green" | "lotus" | "wood";

export const BOARD_THEMES: Record<
  BoardTheme,
  { label: string; light: string; dark: string; lastMoveLight: string; lastMoveDark: string; coordLight: string; coordDark: string }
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

  const ranks = orientation === "w" ? RANKS : [...RANKS].reverse();
  const files = orientation === "w" ? FILES : [...FILES].reverse();

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px] select-none overflow-hidden rounded-2xl shadow-lg ring-1 ring-slate-900/10">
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
            const isCheckKing =
              inCheck && piece?.type === "k" && piece.color === checkColor;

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
                onClick={() => onSquareClick(sq)}
                aria-label={`Ô ${sq}`}
                style={{ backgroundColor: bg }}
                className="relative flex h-full w-full items-center justify-center p-[6%] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 disabled:cursor-default"
              >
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
                  <span className="relative z-10 h-full w-full transition-transform duration-150 ease-out active:scale-95">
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

                {/* Rank coordinate (left edge) */}
                {fIdx === 0 && (
                  <span
                    aria-hidden="true"
                    style={{ color: isLight ? palette.coordLight : palette.coordDark }}
                    className="pointer-events-none absolute top-[4%] left-[6%] text-[9px] font-bold leading-none sm:text-[10px]"
                  >
                    {rank}
                  </span>
                )}

                {/* File coordinate (bottom edge) */}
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
