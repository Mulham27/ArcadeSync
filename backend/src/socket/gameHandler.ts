// gameHandler.ts
// Handles generic Room lifecycle events (Create, Join, Leave)

import { Server, Socket } from "socket.io";
import {
  createRoom,
  getRoom,
  generateRoomId,
  GameType,
  removePlayerFromRoom,
} from "./roomManager";
import { createInitialState as createTTTState, PlayerSymbol } from "./tictactoeLogic";
import { registerTictactoeHandlers } from "./tictactoeHandler";
import { register2048Handlers } from "./game2048Handler";

export function registerGameHandlers(io: Server, socket: Socket): void {
  // Pass to specialized handlers
  registerTictactoeHandlers(io, socket);
  // register2048Handlers is already called in server.ts but we could unify it here eventually.

  // ─────────────────────────────────────────────
  // CLIENT → SERVER: "create_room"
  // ─────────────────────────────────────────────
  socket.on("create_room", ({ symbol: preferredSymbol, gameType = "tictactoe" }: { symbol?: PlayerSymbol; gameType?: GameType } = {}) => {
    const roomId = generateRoomId();
    
    let initialState: any = {};
    if (gameType === "tictactoe") {
      initialState = createTTTState();
      // Assign first player
      initialState.players.push({ id: socket.id, symbol: preferredSymbol || "X" });
    } else {
      // Default empty player list for other games
      initialState = { players: [] };
    }

    createRoom(roomId, gameType, initialState);
    socket.join(roomId);

    // Confirm to creator
    const symbol = gameType === "tictactoe" ? initialState.players[0].symbol : null;
    socket.emit("room_created", { roomId, symbol, gameType });
    console.log(`[Room] Created: ${roomId} (${gameType}) by ${socket.id}`);
  });

  // ─────────────────────────────────────────────
  // CLIENT → SERVER: "join_room"
  // ─────────────────────────────────────────────
  socket.on("join_room", ({ roomId }: { roomId: string }) => {
    const room = getRoom(roomId);
    if (!room) {
      socket.emit("error", { message: "Room not found" });
      return;
    }

    if (room.gameState.players.length >= 2) {
      socket.emit("error", { message: "Room is full" });
      return;
    }

    let symbol: any = null;
    if (room.gameType === "tictactoe") {
      const firstPlayerSymbol = room.gameState.players[0].symbol;
      symbol = firstPlayerSymbol === "X" ? "O" : "X";
      room.gameState.players.push({ id: socket.id, symbol });
    } else {
      room.gameState.players.push({ id: socket.id });
    }

    socket.join(roomId);
    socket.emit("room_joined", { roomId, symbol });
    console.log(`[Room] ${socket.id} joined ${roomId} as ${symbol || 'player'}`);

    // Both players ready
    if (room.gameState.players.length === 2) {
      io.to(roomId).emit("game_start", {
        gameState: room.gameState,
        gameType: room.gameType,
      });
    }
  });

  // ─────────────────────────────────────────────
  // DISCONNECT handling
  // ─────────────────────────────────────────────
  // We'll use a local map or the roomManager to find rooms the socket belongs to.
  // For now, the existing roomManager.removePlayerFromRoom is called during disconnect.
}
