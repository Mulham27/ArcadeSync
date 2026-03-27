"use strict";
// roomManager.ts
// Manages all active game rooms in memory
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRoomId = generateRoomId;
exports.createRoom = createRoom;
exports.getRoom = getRoom;
exports.deleteRoom = deleteRoom;
exports.addPlayerToRoom = addPlayerToRoom;
exports.removePlayerFromRoom = removePlayerFromRoom;
exports.checkWinner = checkWinner;
exports.checkDraw = checkDraw;
exports.resetGame = resetGame;
// In-memory store: roomId -> Room
const rooms = new Map();
/** Generate a short random room ID */
function generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}
/** Create a brand-new room */
function createRoom(roomId, gameType = "tictactoe") {
    const room = {
        id: roomId,
        gameType,
        gameState: {
            board: Array(9).fill(""),
            currentPlayer: "X",
            players: [],
            winner: null,
            gameOver: false,
            scores: { X: 0, O: 0, draws: 0 },
        },
    };
    rooms.set(roomId, room);
    return room;
}
/** Find an existing room by ID */
function getRoom(roomId) {
    return rooms.get(roomId);
}
/** Remove a room entirely */
function deleteRoom(roomId) {
    rooms.delete(roomId);
}
/** Add a player to the room. Returns the assigned symbol or null if room is full */
function addPlayerToRoom(roomId, socketId, preferredSymbol) {
    const room = rooms.get(roomId);
    if (!room)
        return null;
    if (room.gameState.players.length >= 2)
        return null; // Room full
    let symbol;
    if (room.gameState.players.length === 0) {
        // First player can pick their symbol
        symbol = preferredSymbol || "X";
    }
    else {
        // Second player gets whatever is left
        const firstPlayerSymbol = room.gameState.players[0].symbol;
        symbol = firstPlayerSymbol === "X" ? "O" : "X";
    }
    room.gameState.players.push({ id: socketId, symbol });
    return symbol;
}
/** Remove a player from the room by socket ID */
function removePlayerFromRoom(roomId, socketId) {
    const room = rooms.get(roomId);
    if (!room)
        return;
    room.gameState.players = room.gameState.players.filter((p) => p.id !== socketId);
    // If no players left, clean up the room
    if (room.gameState.players.length === 0) {
        rooms.delete(roomId);
    }
}
/** Check winning conditions. Returns "X" or "O" or null */
function checkWinner(board) {
    const winPatterns = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
        [0, 4, 8], [2, 4, 6], // diagonals
    ];
    for (const [a, b, c] of winPatterns) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a];
        }
    }
    return null;
}
/** Check if the board is a draw (all filled, no winner) */
function checkDraw(board) {
    return board.every((cell) => cell !== "");
}
/** Reset the game state inside a room for a rematch */
function resetGame(roomId) {
    const room = rooms.get(roomId);
    if (!room)
        return null;
    room.gameState.board = Array(9).fill("");
    room.gameState.currentPlayer = "X";
    room.gameState.winner = null;
    room.gameState.gameOver = false;
    return room.gameState;
}
