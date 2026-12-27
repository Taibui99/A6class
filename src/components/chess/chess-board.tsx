"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Chess, type Square, type PieceSymbol, type Color } from "chess.js";
import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { Key } from "chessground/types";
import "chessground/assets/chessground.base.css";
import "chessground/assets/chessground.brown.css";
import "chessground/assets/chessground.cburnett.css";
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

function computeDests(game: Chess): Map<Key, Key[]> {
  const dests = new Map<Key, Key[]>();
  const moves = game.moves({ verbose: true });
  for (const m of moves) {
    const from = m.from as Key;
    const to = m.to as Key;
    const list = dests.get(from);
    if (list) list.push(to);
    else dests.set(from, [to]);
  }
  return dests;
}

export function ChessBoard({
  game,
  orientation = "w",
  theme = "green",
  selectedSquare,
  lastMove,
  hintMove,
  pendingPromotion,
  disabled = false,
  onSquareClick,
  onMove,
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
  onMove?: (from: Square, to: Square) => void;
  onPickPromotion: (piece: PieceSymbol) => void;
  onCancelPromotion: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);
  const onSquareClickRef = useRef(onSquareClick);
  const onMoveRef = useRef(onMove);
  onSquareClickRef.current = onSquareClick;
  onMoveRef.current = onMove;

  const fen = game.fen();
  const turnColor = game.turn() === "w" ? "white" : "black";
  const dests = useMemo(() => computeDests(game), [fen, game]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const api = Chessground(el, {
      fen,
      orientation: orientation === "w" ? "white" : "black",
      turnColor,
      coordinates: true,
      highlight: {
        lastMove: true,
        check: true,
      },
      animation: {
        enabled: true,
        duration: 210,
      },
      draggable: {
        enabled: !disabled,
        showGhost: true,
      },
      selectable: {
        enabled: !disabled,
      },
      drawable: {
        enabled: true,
        visible: true,
      },
      movable: {
        free: false,
        color: disabled ? undefined : turnColor,
        dests,
        showDests: true,
        events: {
          after: (orig: Key, dest: Key) => {
            if (onMoveRef.current) {
              onMoveRef.current(orig as Square, dest as Square);
            } else {
              onSquareClickRef.current(orig as Square);
              onSquareClickRef.current(dest as Square);
            }
          },
        },
      },
    });

    apiRef.current = api;
    return () => {
      api.destroy();
      apiRef.current = null;
    };
    // Mount once; sync updates in the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;

    api.set({
      fen,
      orientation: orientation === "w" ? "white" : "black",
      turnColor,
      check: game.isCheck(),
      selected: (selectedSquare as Key) ?? undefined,
      lastMove: lastMove ? [lastMove.from as Key, lastMove.to as Key] : undefined,
      draggable: {
        enabled: !disabled,
        showGhost: true,
      },
      selectable: {
        enabled: !disabled,
      },
      movable: {
        free: false,
        color: disabled ? undefined : turnColor,
        dests,
        showDests: true,
        events: {
          after: (orig: Key, dest: Key) => {
            if (onMoveRef.current) {
              onMoveRef.current(orig as Square, dest as Square);
            } else {
              onSquareClickRef.current(orig as Square);
              onSquareClickRef.current(dest as Square);
            }
          },
        },
      },
    });

    // Show Lichess-style cyan arrow for Hint move
    api.setShapes(
      hintMove
        ? [{ orig: hintMove.from as Key, dest: hintMove.to as Key, brush: "blue" }]
        : []
    );
  }, [fen, orientation, turnColor, selectedSquare, lastMove, hintMove, disabled, dests, game]);

  const themeClass =
    theme === "lotus"
      ? "cg-theme-lotus"
      : theme === "wood"
        ? "cg-theme-wood"
        : "cg-theme-green";

  return (
    <div
      className={`relative mx-auto aspect-square w-full max-w-[460px] touch-none select-none overflow-hidden rounded-2xl shadow-lg ring-1 ring-slate-900/10 ${themeClass}`}
    >
      <div ref={containerRef} className="cg-wrap block h-full w-full" style={{ width: "100%", height: "100%" }} />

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
