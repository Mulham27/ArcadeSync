import { Server, Socket } from "socket.io";
import { createBoard, applyMove, hasWon, hasLost, Board, Direction } from "./game2048Logic";
import { generateRoomId } from "./roomManager";

const MOVE_COOLDOWN_MS = 150;
const GAME_DURATION_MS = 3 * 60 * 1000;

interface PlayerState {
  id: string; // socketId or 'AI'
  score: number;
  board: Board;
  lastMoveAt: number;
  ready: boolean;
  isAI?: boolean;
}

interface RoomState {
  id: string;
  players: Record<string, PlayerState>;
  status: "waiting" | "countdown" | "playing" | "finished";
  winner: string | null;
  timer: NodeJS.Timeout | null;
  aiDifficulty?: "easy" | "medium" | "hard";
}

import { getRoom, createRoom as createGenericRoom, getAllRooms } from "./roomManager";

function createRoomState(roomId: string): RoomState {
  return {
    id: roomId,
    players: {},
    status: "waiting",
    winner: null,
    timer: null,
  };
}

export function register2048Handlers(io: Server, socket: Socket) {
  // ─── Join Room ──────────────────────────────────────────────────────────
  socket.on("2048:join", ({ roomId, playerId }: { roomId: string; playerId: string }) => {
    let room = getRoom(roomId)?.gameState as RoomState;
    if (!room) {
      const roomObj = createGenericRoom(roomId, "2048", createRoomState(roomId));
      room = roomObj.gameState;
    }

    if (Object.keys(room.players).length >= 2) {
      socket.emit("2048:error", { message: "Room full" });
      return;
    }

    socket.join(roomId);
    room.players[socket.id] = { id: playerId, score: 0, board: createBoard(), lastMoveAt: 0, ready: false };

    socket.emit("2048:joined", {
      playerId,
      playerCount: Object.keys(room.players).length,
    });

    io.to(roomId).emit("2048:playerUpdate", {
      players: sanitizePlayers(room.players),
    });

    if (Object.keys(room.players).length === 2) {
      startCountdown(io, room);
    }
  });

  // ─── Join AI ────────────────────────────────────────────────────────────
  socket.on("2048:joinAI", ({ roomId, playerId, difficulty }: { roomId: string; playerId: string; difficulty: "easy" | "medium" | "hard" }) => {
    let room = getRoom(roomId)?.gameState as RoomState;
    if (!room) {
      const roomObj = createGenericRoom(roomId, "2048", createRoomState(roomId));
      room = roomObj.gameState;
    }

    socket.join(roomId);
    room.players[socket.id] = { id: playerId, score: 0, board: createBoard(), lastMoveAt: 0, ready: true };
    room.players["AI"] = { id: "AI", score: 0, board: createBoard(), lastMoveAt: 0, ready: true, isAI: true };
    room.aiDifficulty = difficulty || "medium";

    socket.emit("2048:joined", { playerId, playerCount: 2 });
    startCountdown(io, room);
  });

  // ─── Move ───────────────────────────────────────────────────────────────
  socket.on("2048:move", ({ roomId, direction }: { roomId: string; direction: Direction }) => {
    const room = getRoom(roomId)?.gameState as RoomState;
    if (!room || room.status !== "playing") return;

    const player = room.players[socket.id];
    if (!player) return;

    const now = Date.now();
    if (now - player.lastMoveAt < MOVE_COOLDOWN_MS) return;
    player.lastMoveAt = now;

    const { board, score, moved } = applyMove(player.board, direction);
    if (!moved) return;

    player.board = board;
    player.score += score;

    const wonBoard = hasWon(board);
    const lostBoard = hasLost(board);

    if (wonBoard) {
      endGame(io, room, socket.id, "tile_2048");
      return;
    }

    if (lostBoard) {
      const otherId = Object.keys(room.players).find(id => id !== socket.id);
      endGame(io, room, otherId ?? socket.id, "no_moves");
      return;
    }

    io.to(roomId).emit("2048:boardUpdate", {
      boards: extractBoards(room.players),
      movedBy: socket.id,
      players: sanitizePlayers(room.players),
    });
  });

  // ─── Disconnect ─────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    getAllRooms().forEach((roomObj, roomId) => {
      const room = roomObj.gameState as RoomState;
      if (roomObj.gameType === "2048" && room.players[socket.id]) {
        delete room.players[socket.id];
        if (room.status === "playing") {
          const remaining = Object.keys(room.players).find(id => id !== "AI");
          if (remaining) {
            endGame(io, room, remaining, "opponent_left");
          }
        }
        if (Object.keys(room.players).length === 0) {
          if (room.timer) clearTimeout(room.timer);
          getAllRooms().delete(roomId);
        }
      }
    });
  });
}

function startCountdown(io: Server, room: RoomState) {
  room.status = "countdown";
  let count = 3;

  io.to(room.id).emit("2048:countdown", { count });

  const tick = setInterval(() => {
    count--;
    if (count > 0) {
      io.to(room.id).emit("2048:countdown", { count });
    } else {
      clearInterval(tick);
      room.status = "playing";
      io.to(room.id).emit("2048:start", {
        boards: extractBoards(room.players),
        players: sanitizePlayers(room.players),
        duration: GAME_DURATION_MS,
      });

      room.timer = setTimeout(() => {
        if (room.status !== "playing") return;
        const winnerId = highestScorePlayer(room.players);
        endGame(io, room, winnerId, "timeout");
      }, GAME_DURATION_MS);

      if (room.players["AI"]) {
        startAILoop(io, room);
      }
    }
  }, 1000);
}

function endGame(io: Server, room: RoomState, winnerId: string, reason: string) {
  if (room.status === "finished") return;
  room.status = "finished";
  room.winner = winnerId;
  if (room.timer) clearTimeout(room.timer);

  io.to(room.id).emit("2048:gameOver", {
    winner: winnerId,
    reason,
    players: sanitizePlayers(room.players),
    boards: extractBoards(room.players),
  });
}

const AI_INTERVAL = { easy: 2000, medium: 800, hard: 350 };

function startAILoop(io: Server, room: RoomState) {
  const interval = AI_INTERVAL[room.aiDifficulty || "medium"];

  const loop = setInterval(() => {
    if (room.status !== "playing") { clearInterval(loop); return; }

    const aiPlayer = room.players["AI"];
    const dir = aiPickDirection(aiPlayer.board, room.aiDifficulty || "medium");
    const { board, score, moved } = applyMove(aiPlayer.board, dir);
    if (!moved) return;

    aiPlayer.board = board;
    aiPlayer.score += score;

    const won = hasWon(board);
    if (won) { clearInterval(loop); endGame(io, room, "AI", "tile_2048"); return; }
    
    const lost = hasLost(board);
    if (lost) {
        const otherId = Object.keys(room.players).find(id => id !== "AI");
        clearInterval(loop); endGame(io, room, otherId || "AI", "no_moves"); return;
    }

    io.to(room.id).emit("2048:boardUpdate", {
      boards: extractBoards(room.players),
      movedBy: "AI",
      players: sanitizePlayers(room.players),
    });
  }, interval);
}

function aiPickDirection(board: Board, difficulty: string): Direction {
  const preferred: Direction[] = ["up", "left", "down", "right"];

  if (difficulty === "hard") {
    let bestDir: Direction = preferred[0];
    let bestScore = -1;
    for (const dir of preferred) {
      const { moved, score, board: next } = applyMove(board, dir);
      if (!moved) continue;
      const empty = next.flat().filter(v => v === 0).length;
      const val = score + empty * 4;
      if (val > bestScore) { bestScore = val; bestDir = dir; }
    }
    return bestDir;
  }

  for (const dir of preferred) {
    const { moved } = applyMove(board, dir);
    if (moved) return dir;
  }
  return preferred[0];
}

function sanitizePlayers(players: Record<string, PlayerState>) {
  return Object.entries(players).map(([socketId, p]) => ({
    socketId,
    id: p.id,
    score: p.score,
    isAI: p.isAI ?? false,
  }));
}

function highestScorePlayer(players: Record<string, PlayerState>) {
  return Object.entries(players).sort((a, b) => b[1].score - a[1].score)[0][0];
}

function extractBoards(players: Record<string, PlayerState>): Record<string, Board> {
  const boards: Record<string, Board> = {};
  for (const [id, p] of Object.entries(players)) {
    boards[id] = p.board;
  }
  return boards;
}
