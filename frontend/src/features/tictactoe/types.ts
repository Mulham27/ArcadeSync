// features/tictactoe/types.ts

export type Player = "X" | "O";

export interface PlayerEntry {
  id: string;
  symbol: Player;
}

export interface TicTacToeGameState {
  board: string[];
  currentPlayer: Player;
  players: PlayerEntry[];
  winner: string | null;
  gameOver: boolean;
  scores: { X: number; O: number; draws: number };
}
