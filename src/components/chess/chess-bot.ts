import { Chess, type Move } from "chess.js";

export type BotLevel = "easy" | "medium" | "hard";

const PIECE_VALUE: Record<string, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-Square Tables (White's perspective, index 0 = a8 .. 63 = h1)
const PST_PAWN = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
   5,  5, 10, 27, 27, 10,  5,  5,
   0,  0,  0, 24, 24,  0,  0,  0,
   5, -5,-10,  0,  0,-10, -5,  5,
   5, 10, 10,-20,-20, 10, 10,  5,
   0,  0,  0,  0,  0,  0,  0,  0,
];

const PST_KNIGHT = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 12, 16, 16, 12,  0,-30,
  -30,  5, 16, 22, 22, 16,  5,-30,
  -30,  0, 16, 22, 22, 16,  0,-30,
  -30,  5, 12, 16, 16, 12,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50,
];

const PST_BISHOP = [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  6, 12, 12,  6,  0,-10,
  -10,  6,  6, 12, 12,  6,  6,-10,
  -10,  0, 12, 12, 12, 12,  0,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  6,  0,  0,  0,  0,  6,-10,
  -20,-10,-10,-10,-10,-10,-10,-20,
];

const PST_ROOK = [
   0,  0,  0,  0,  0,  0,  0,  0,
   6, 10, 10, 10, 10, 10, 10,  6,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
   0,  0,  0,  6,  6,  0,  0,  0,
];

const PST_QUEEN = [
  -20,-10,-10, -5, -5,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5,  5,  5,  5,  0,-10,
   -5,  0,  5,  5,  5,  5,  0, -5,
    0,  0,  5,  5,  5,  5,  0, -5,
  -10,  5,  5,  5,  5,  5,  0,-10,
  -10,  0,  5,  0,  0,  0,  0,-10,
  -20,-10,-10, -5, -5,-10,-10,-20,
];

const PST_KING = [
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20,
  -10,-20,-20,-20,-20,-20,-20,-10,
   20, 20,  0,  0,  0,  0, 20, 20,
   20, 32, 12,  0,  0, 12, 32, 20,
];

const PST_MAP: Record<string, number[]> = {
  p: PST_PAWN,
  n: PST_KNIGHT,
  b: PST_BISHOP,
  r: PST_ROOK,
  q: PST_QUEEN,
  k: PST_KING,
};

function evaluateBoard(game: Chess, ply: number): number {
  if (game.isCheckmate()) {
    // Prefer faster mates & delay getting mated
    return game.turn() === "w" ? -(99999 - ply) : 99999 - ply;
  }
  if (game.isDraw() || game.isStalemate() || game.isInsufficientMaterial()) {
    return 0;
  }

  const board = game.board();
  let score = 0;
  let wBishops = 0;
  let bBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const base = PIECE_VALUE[sq.type] ?? 0;
      const table = PST_MAP[sq.type];
      const idx = sq.color === "w" ? r * 8 + c : (7 - r) * 8 + c;
      const val = base + (table ? table[idx] : 0);
      if (sq.color === "w") {
        score += val;
        if (sq.type === "b") wBishops++;
      } else {
        score -= val;
        if (sq.type === "b") bBishops++;
      }
    }
  }

  // Bishop pair bonus
  if (wBishops >= 2) score += 30;
  if (bBishops >= 2) score -= 30;

  return score;
}

function moveHeuristic(m: Move): number {
  let s = 0;
  if (m.captured) {
    // MVV-LVA: capture high-value pieces with low-value pieces first
    s += (PIECE_VALUE[m.captured] ?? 0) * 10 - (PIECE_VALUE[m.piece] ?? 0);
  }
  if (m.promotion) s += 850;
  if (m.san.includes("#")) s += 10000;
  else if (m.san.includes("+")) s += 60;
  if (m.san === "O-O" || m.san === "O-O-O") s += 70;
  return s;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => moveHeuristic(b) - moveHeuristic(a));
}

function quiescence(
  game: Chess,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ply: number,
  qDepth: number
): number {
  const standPat = evaluateBoard(game, ply);
  if (qDepth <= 0 || game.isGameOver()) return standPat;

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  const captures = orderMoves(
    game.moves({ verbose: true }).filter((m) => Boolean(m.captured || m.promotion))
  );

  if (maximizing) {
    for (const m of captures) {
      game.move(m);
      const val = quiescence(game, alpha, beta, false, ply + 1, qDepth - 1);
      game.undo();
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    }
    return alpha;
  } else {
    for (const m of captures) {
      game.move(m);
      const val = quiescence(game, alpha, beta, true, ply + 1, qDepth - 1);
      game.undo();
      if (val <= alpha) return alpha;
      if (val < beta) beta = val;
    }
    return beta;
  }
}

function minimax(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ply: number,
  useQuiescence: boolean
): number {
  if (game.isGameOver()) {
    return evaluateBoard(game, ply);
  }
  if (depth === 0) {
    return useQuiescence
      ? quiescence(game, alpha, beta, maximizing, ply, 3)
      : evaluateBoard(game, ply);
  }

  const moves = orderMoves(game.moves({ verbose: true }));
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      game.move(m);
      const val = minimax(game, depth - 1, alpha, beta, false, ply + 1, useQuiescence);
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
      const val = minimax(game, depth - 1, alpha, beta, true, ply + 1, useQuiescence);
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

  const maximizing = game.turn() === "w";
  const depth = level === "hard" ? 3 : 2;
  const useQuiescence = level !== "easy";

  const scored: { move: Move; score: number }[] = [];
  for (const m of moves) {
    game.move(m);
    const score = minimax(game, depth - 1, -Infinity, Infinity, !maximizing, 1, useQuiescence);
    game.undo();
    scored.push({ move: m, score });
  }

  scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
  const topScore = scored[0].score;

  // Easy: friendly natural play (picks from reasonable top moves instead of random chaos)
  if (level === "easy") {
    const pool = scored.filter((x) => Math.abs(x.score - topScore) <= 150).slice(0, 5);
    return pool[Math.floor(Math.random() * pool.length)]?.move ?? scored[0].move;
  }

  // Medium: slight variety among nearly equal top moves (~25cp)
  if (level === "medium") {
    const pool = scored.filter((x) => Math.abs(x.score - topScore) <= 25).slice(0, 3);
    return pool[Math.floor(Math.random() * pool.length)]?.move ?? scored[0].move;
  }

  // Hard: pick strongest move (tiny tie-break randomness only for exact equals)
  const exactBest = scored.filter((x) => x.score === topScore);
  return exactBest[Math.floor(Math.random() * exactBest.length)]?.move ?? scored[0].move;
}
