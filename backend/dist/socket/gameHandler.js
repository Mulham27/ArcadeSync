"use strict";
// gameHandler.ts
// Registers all Socket.io event listeners and coordinates game flow
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerGameHandlers = registerGameHandlers;
const roomManager_1 = require("./roomManager");
function registerGameHandlers(io, socket) {
    // Track which room this socket is in (for disconnect handling)
    let currentRoomId = null;
    // ─────────────────────────────────────────────
    // CLIENT → SERVER: "create_room"
    // Creates a new room and joins the creator
    // ─────────────────────────────────────────────
    socket.on("create_room", ({ symbol: preferredSymbol, gameType = "tictactoe" } = {}) => {
        const roomId = (0, roomManager_1.generateRoomId)();
        (0, roomManager_1.createRoom)(roomId, gameType);
        const symbol = (0, roomManager_1.addPlayerToRoom)(roomId, socket.id, preferredSymbol);
        if (!symbol) {
            socket.emit("error", { message: "Failed to create room" });
            return;
        }
        socket.join(roomId);
        currentRoomId = roomId;
        // Confirm room creation to the creator
        socket.emit("room_created", { roomId, symbol, gameType });
        console.log(`[Room] Created: ${roomId} (${gameType}) by socket ${socket.id}`);
    });
    // ─────────────────────────────────────────────
    // CLIENT → SERVER: "join_room"
    // Joins an existing room
    // ─────────────────────────────────────────────
    socket.on("join_room", ({ roomId }) => {
        const room = (0, roomManager_1.getRoom)(roomId);
        if (!room) {
            socket.emit("error", { message: "Room not found" });
            return;
        }
        if (room.gameState.players.length >= 2) {
            socket.emit("error", { message: "Room is already full" });
            return;
        }
        const symbol = (0, roomManager_1.addPlayerToRoom)(roomId, socket.id);
        if (!symbol) {
            socket.emit("error", { message: "Could not join room" });
            return;
        }
        socket.join(roomId);
        currentRoomId = roomId;
        // Tell the joining player their symbol
        socket.emit("room_joined", { roomId, symbol });
        console.log(`[Room] ${socket.id} joined ${roomId} as ${symbol}`);
        // Both players are ready → broadcast game_start with the full state
        io.to(roomId).emit("game_start", {
            gameState: room.gameState,
            gameType: room.gameType,
        });
    });
    // ─────────────────────────────────────────────
    // CLIENT → SERVER: "make_move" (Tic-Tac-Toe only for now)
    // ─────────────────────────────────────────────
    socket.on("make_move", ({ roomId, index }) => {
        const room = (0, roomManager_1.getRoom)(roomId);
        if (!room || room.gameType !== "tictactoe")
            return;
        const { gameState } = room;
        if (gameState.gameOver)
            return;
        if (index < 0 || index > 8)
            return;
        if (gameState.board[index] !== "")
            return;
        const playerEntry = gameState.players.find((p) => p.id === socket.id);
        if (!playerEntry || playerEntry.symbol !== gameState.currentPlayer)
            return;
        // Apply the move
        gameState.board[index] = gameState.currentPlayer;
        // Broadcast the updated board to both players
        io.to(roomId).emit("move_made", {
            board: gameState.board,
            index,
            symbol: gameState.currentPlayer,
        });
        // Check win/draw
        const winner = (0, roomManager_1.checkWinner)(gameState.board);
        if (winner) {
            gameState.gameOver = true;
            gameState.winner = winner;
            gameState.scores[winner] += 1;
            io.to(roomId).emit("game_over", { winner, board: gameState.board, scores: gameState.scores });
            return;
        }
        if ((0, roomManager_1.checkDraw)(gameState.board)) {
            gameState.gameOver = true;
            gameState.winner = "draw";
            gameState.scores.draws += 1;
            io.to(roomId).emit("game_over", { winner: "draw", board: gameState.board, scores: gameState.scores });
            return;
        }
        // Switch turn
        gameState.currentPlayer = gameState.currentPlayer === "X" ? "O" : "X";
        io.to(roomId).emit("turn_changed", { currentPlayer: gameState.currentPlayer });
    });
    // ─────────────────────────────────────────────
    // CLIENT → SERVER: "restart_game"
    // ─────────────────────────────────────────────
    socket.on("restart_game", ({ roomId }) => {
        const newState = (0, roomManager_1.resetGame)(roomId);
        if (!newState)
            return;
        io.to(roomId).emit("game_start", { gameState: newState, gameType: "tictactoe" });
    });
    // ─────────────────────────────────────────────
    // DISCONNECT handling
    // ─────────────────────────────────────────────
    socket.on("disconnect", () => {
        if (!currentRoomId)
            return;
        console.log(`[Room] Socket ${socket.id} disconnected from ${currentRoomId}`);
        socket.to(currentRoomId).emit("player_left", { message: "Your opponent has left the game." });
        (0, roomManager_1.removePlayerFromRoom)(currentRoomId, socket.id);
        currentRoomId = null;
    });
}
