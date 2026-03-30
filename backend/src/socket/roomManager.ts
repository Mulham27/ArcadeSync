// roomManager.ts
// Manages all active game rooms in memory

export type Player = "X" | "O";
export type GameType = "tictactoe" | "snake" | "pacman" | "2048";

export interface TicTacToeGameState {
  board: string[]; // 9 squares, "" means empty
  currentPlayer: Player; // whose turn it is
  players: { id: string; symbol: Player }[]; // up to 2 players
  winner: string | null; // socket id of winner, or "draw"
  gameOver: boolean;
  scores: { X: number; O: number; draws: number };
}

// For now, Snake and Pacman will use a placeholder or specialized states if online is added
export interface Room {
  id: string;
  gameType: GameType;
  gameState: TicTacToeGameState; // Only TTT is fully managed by server for now
}

// In-memory store: roomId -> Room
const rooms = new Map<string, Room>();

/** Generate a short random room ID */
export function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

/** Create a brand-new room */
export function createRoom(roomId: string, gameType: GameType = "tictactoe"): Room {
  const room: Room = {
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
export function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId);
}

/** Remove a room entirely */
export function deleteRoom(roomId: string): void {
  rooms.delete(roomId);
}

/** Add a player to the room. Returns the assigned symbol or null if room is full */
export function addPlayerToRoom(
  roomId: string,
  socketId: string,
  preferredSymbol?: Player
): Player | null {
  const room = rooms.get(roomId);
  if (!room) return null;

  if (room.gameState.players.length >= 2) return null; // Room full

  let symbol: Player;
  if (room.gameState.players.length === 0) {
    // First player can pick their symbol
    symbol = preferredSymbol || "X";
  } else {
    // Second player gets whatever is left
    const firstPlayerSymbol = room.gameState.players[0].symbol;
    symbol = firstPlayerSymbol === "X" ? "O" : "X";
  }

  room.gameState.players.push({ id: socketId, symbol });
  return symbol;
}

/** Remove a player from the room by socket ID */
export function removePlayerFromRoom(roomId: string, socketId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;

  room.gameState.players = room.gameState.players.filter(
    (p) => p.id !== socketId
  );

  // If no players left, clean up the room
  if (room.gameState.players.length === 0) {
    rooms.delete(roomId);
  }
}

/** Check winning conditions. Returns "X" or "O" or null */
export function checkWinner(board: string[]): Player | null {
  const winPatterns = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6],             // diagonals
  ];

  for (const [a, b, c] of winPatterns) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a] as Player;
    }
  }
  return null;
}

/** Check if the board is a draw (all filled, no winner) */
export function checkDraw(board: string[]): boolean {
  return board.every((cell) => cell !== "");
}

/** Reset the game state inside a room for a rematch */
export function resetGame(roomId: string): TicTacToeGameState | null {
  const room = rooms.get(roomId);
  if (!room) return null;

  room.gameState.board = Array(9).fill("");
  room.gameState.currentPlayer = "X";
  room.gameState.winner = null;
  room.gameState.gameOver = false;

  return room.gameState;
}
