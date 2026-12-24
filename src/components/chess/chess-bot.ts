import { Chess, type Move } from "chess.js";

export type BotLevel = "easy" | "medium" | "hard";

const PIECE_VALUE: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Lightweight center-control bonus table (from White's perspective, index 0 = a8)
const CENTER_BONUS = [
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 4, 4, 4, 4, 4, 4, 0,
  0, 4, 12, 16, 16, 12, 4, 0,
  0, 6, 16, 24, 24, 16, 6, 0,
  0, 6, 16, 24, 24, 16, 6, 0,
  0, 4, 12, 16, 16, 12, 4, 0,
  0, 4, 4, 4, 4, 4, 4, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
];

function evaluateBoard(game: Chess): number {
  if (game.isCheckmate()) {
    return game.turn() === "w" ? -99999 : 99999;
  }
  if (game.isDraw() || game.isStalemate() || game.isInsufficientMaterial()) {
    return 0;
  }
  const board = game.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const base = PIECE_VALUE[sq.type] ?? 0;
      const idx = r * 8 + c;
      const bonus = sq.type === "k" ? 0 : CENTER_BONUS[idx];
      const val = base + bonus;
      score += sq.color === "w" ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const scoreA = (a.captured ? 10 : 0) + (a.promotion ? 8 : 0) + (a.san.includes("+") ? 3 : 0);
    const scoreB = (b.captured ? 10 : 0) + (b.promotion ? 8 : 0) + (b.san.includes("+") ? 3 : 0);
    return scoreB - scoreA;
  });
}

function minimax(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): number {
  if (depth === 0 || game.isGameOver()) {
    return evaluateBoard(game);
  }
  const moves = orderMoves(game.moves({ verbose: true }));
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      game.move(m);
      const val = minimax(game, depth - 1, alpha, beta, false);
      game.undo();
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      game.move(m);
      const val = minimax(game, depth - 1, alpha, beta, true);
      game.undo();
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function pickBestMove(fen: string, level: BotLevel): Move | null {
  const game = new Chess(fen);
  const moves = orderMoves(game.moves({ verbose: true }));
  if (moves.length === 0) return null;

  if (level === "easy") {
    const captures = moves.filter((m) => Boolean(m.captured));
    if (captures.length > 0 && Math.random() < 0.45) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const maximizing = game.turn() === "w";
  const depth = level === "hard" ? 2 : 1;

  let bestScore = maximizing ? -Infinity : Infinity;
  const bestMoves: Move[] = [];

  for (const m of moves) {
    game.move(m);
    const val = minimax(game, depth - 1, -Infinity, Infinity, !maximizing);
    game.undo();

    if (maximizing) {
      if (val > bestScore) {
        bestScore = val;
        bestMoves.length = 0;
        bestMoves.push(m);
      } else if (val === bestScore) {
        bestMoves.push(m);
      }
    } else {
      if (val < bestScore) {
        bestScore = val;
        bestMoves.length = 0;
        bestMoves.push(m);
      } else if (val === bestScore) {
        bestMoves.push(m);
      }
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
}
