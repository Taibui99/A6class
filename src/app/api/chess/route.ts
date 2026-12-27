import { NextResponse } from "next/server";
import { Chess } from "chess.js";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/current";

const CHESS_TITLE = "CHESS_V1";
const ROOM_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(len = 6): string {
  let out = "";
  for (let i = 0; i < len; i++) {
    out += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return out;
}

function parseTimeControl(tc: string): { baseMs: number; incMs: number } {
  if (!tc || tc === "0") return { baseMs: 0, incMs: 0 };
  const [b, i] = tc.split("+");
  return {
    baseMs: (Number(b) || 0) * 1000,
    incMs: (Number(i) || 0) * 1000,
  };
}

export type ChessRoomState = {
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

function formatRoom(row: { code: string; state: unknown; updatedAt: Date }) {
  return {
    code: row.code,
    state: row.state as ChessRoomState,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code")?.trim().toUpperCase();

  if (code) {
    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room || room.title !== CHESS_TITLE) {
      return NextResponse.json({ error: "Không tìm thấy phòng cờ." }, { status: 404 });
    }
    return NextResponse.json({ room: formatRoom(room) });
  }

  const cutoff = new Date(Date.now() - 30 * 60_000);
  const rows = await prisma.gameRoom.findMany({
    where: { title: CHESS_TITLE, updatedAt: { gte: cutoff } },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  const waiting = rows
    .map(formatRoom)
    .filter((r) => r.state?.status === "WAITING");

  return NextResponse.json({ rooms: waiting });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");

  const me = { id: user.id, name: user.fullName, avatarUrl: user.avatarUrl ?? null };

  if (action === "create" || action === "quick_match") {
    const timeControl = typeof body.timeControl === "string" ? body.timeControl : "300+0";

    if (action === "quick_match") {
      const cutoff = new Date(Date.now() - 20 * 60_000);
      const candidates = await prisma.gameRoom.findMany({
        where: { title: CHESS_TITLE, updatedAt: { gte: cutoff } },
        orderBy: { updatedAt: "asc" },
        take: 15,
      });

      const matchedCandidates = candidates.filter((r) => {
        const s = r.state as unknown as ChessRoomState;
        return (
          s?.status === "WAITING" &&
          s.timeControl === timeControl &&
          s.white?.id !== user.id
        );
      });

      for (const match of matchedCandidates) {
        const prev = match.state as unknown as ChessRoomState;
        const nextState: ChessRoomState = {
          ...prev,
          status: "PLAYING",
          black: me,
          lastMoveAt: Date.now(),
        };
        const claimed = await prisma.$executeRaw`
          UPDATE "GameRoom"
          SET "state" = ${JSON.stringify(nextState)}::jsonb, "updatedAt" = NOW()
          WHERE "code" = ${match.code}
            AND "title" = ${CHESS_TITLE}
            AND "state"->>'status' = 'WAITING'
        `;
        if (claimed === 1) {
          return NextResponse.json({
            room: {
              code: match.code,
              state: nextState,
              updatedAt: new Date().toISOString(),
            },
            role: "b",
          });
        }
      }
    }

    const { baseMs } = parseTimeControl(timeControl);
    let code = generateCode(6);
    for (let i = 0; i < 4; i++) {
      const exists = await prisma.gameRoom.findUnique({ where: { code }, select: { id: true } });
      if (!exists) break;
      code = generateCode(6);
    }

    const initialState: ChessRoomState = {
      status: "WAITING",
      timeControl,
      fen: new Chess().fen(),
      history: [],
      lastMove: null,
      white: me,
      black: null,
      whiteMs: baseMs,
      blackMs: baseMs,
      lastMoveAt: null,
      winner: null,
      endReason: null,
    };

    const created = await prisma.gameRoom.create({
      data: { code, title: CHESS_TITLE, pairs: [], state: initialState },
    });
    return NextResponse.json({ room: formatRoom(created), role: "w" });
  }

  if (action === "join") {
    const code = String(body.code || "").trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Vui lòng nhập mã phòng." }, { status: 400 });
    }
    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room || room.title !== CHESS_TITLE) {
      return NextResponse.json({ error: "Không tìm thấy phòng cờ với mã này." }, { status: 404 });
    }
    const prev = room.state as unknown as ChessRoomState;
    if (prev.white?.id === user.id) {
      return NextResponse.json({ room: formatRoom(room), role: "w" });
    }
    if (prev.black?.id === user.id) {
      return NextResponse.json({ room: formatRoom(room), role: "b" });
    }
    if (prev.status !== "WAITING") {
      return NextResponse.json({ error: "Phòng này đã đủ người hoặc đã kết thúc." }, { status: 409 });
    }
    const nextState: ChessRoomState = {
      ...prev,
      status: "PLAYING",
      black: me,
      lastMoveAt: Date.now(),
    };
    const claimed = await prisma.$executeRaw`
      UPDATE "GameRoom"
      SET "state" = ${JSON.stringify(nextState)}::jsonb, "updatedAt" = NOW()
      WHERE "code" = ${code}
        AND "title" = ${CHESS_TITLE}
        AND "state"->>'status' = 'WAITING'
    `;
    if (claimed !== 1) {
      return NextResponse.json({ error: "Phòng này đã đủ người hoặc đã kết thúc." }, { status: 409 });
    }
    return NextResponse.json({
      room: { code, state: nextState, updatedAt: new Date().toISOString() },
      role: "b",
    });
  }

  if (action === "move") {
    const code = String(body.code || "").trim().toUpperCase();
    const from = String(body.from || "");
    const to = String(body.to || "");
    const promotion = body.promotion ? String(body.promotion) : undefined;

    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room || room.title !== CHESS_TITLE) {
      return NextResponse.json({ error: "Không tìm thấy phòng cờ." }, { status: 404 });
    }
    const prev = room.state as unknown as ChessRoomState;
    if (prev.status !== "PLAYING") {
      return NextResponse.json({ error: "Ván cờ chưa bắt đầu hoặc đã kết thúc." }, { status: 400 });
    }

    const g = new Chess(prev.fen);
    const turn = g.turn();
    const expectedUid = turn === "w" ? prev.white?.id : prev.black?.id;
    if (expectedUid !== user.id) {
      return NextResponse.json({ error: "Chưa đến lượt của bạn." }, { status: 403 });
    }

    const now = Date.now();
    const { incMs } = parseTimeControl(prev.timeControl);
    let whiteMs = prev.whiteMs;
    let blackMs = prev.blackMs;

    if (prev.timeControl !== "0" && prev.history.length > 0 && prev.lastMoveAt) {
      const elapsed = Math.max(0, now - prev.lastMoveAt);
      if (turn === "w") whiteMs = Math.max(0, whiteMs - elapsed);
      else blackMs = Math.max(0, blackMs - elapsed);
    }

    try {
      const mv = g.move({ from, to, promotion });
      if (!mv) {
        return NextResponse.json({ error: "Nước đi không hợp lệ." }, { status: 400 });
      }
      if (prev.timeControl !== "0") {
        if (turn === "w") whiteMs += incMs;
        else blackMs += incMs;
      }

      let status: ChessRoomState["status"] = "PLAYING";
      let winner: ChessRoomState["winner"] = null;
      let endReason: string | null = null;

      if (g.isCheckmate()) {
        status = "FINISHED";
        winner = turn;
        endReason = "Chiếu bí";
      } else if (g.isStalemate()) {
        status = "FINISHED";
        winner = "draw";
        endReason = "Hòa cờ (Stalemate)";
      } else if (g.isDraw() || g.isInsufficientMaterial() || g.isThreefoldRepetition()) {
        status = "FINISHED";
        winner = "draw";
        endReason = "Hòa cờ";
      }

      const nextState: ChessRoomState = {
        ...prev,
        status,
        fen: g.fen(),
        history: [...prev.history, mv.san],
        lastMove: { from: mv.from, to: mv.to },
        whiteMs,
        blackMs,
        lastMoveAt: now,
        winner,
        endReason,
      };
      const updated = await prisma.gameRoom.update({
        where: { code },
        data: { state: nextState },
      });
      return NextResponse.json({ room: formatRoom(updated) });
    } catch {
      return NextResponse.json({ error: "Nước đi không hợp lệ." }, { status: 400 });
    }
  }

  if (action === "resign") {
    const code = String(body.code || "").trim().toUpperCase();
    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room || room.title !== CHESS_TITLE) {
      return NextResponse.json({ error: "Không tìm thấy phòng cờ." }, { status: 404 });
    }
    const prev = room.state as unknown as ChessRoomState;
    if (prev.white?.id !== user.id && prev.black?.id !== user.id) {
      return NextResponse.json({ error: "Bạn không thuộc phòng này." }, { status: 403 });
    }
    const winner: "w" | "b" = prev.white?.id === user.id ? "b" : "w";
    const nextState: ChessRoomState = {
      ...prev,
      status: "FINISHED",
      winner,
      endReason: "Đối thủ đầu hàng",
    };
    const updated = await prisma.gameRoom.update({
      where: { code },
      data: { state: nextState },
    });
    return NextResponse.json({ room: formatRoom(updated) });
  }

  return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
}
