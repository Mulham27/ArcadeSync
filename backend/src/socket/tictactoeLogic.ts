// tictactoeLogic.ts
// Pure functions for Tic-Tac-Toe logic

export type PlayerSymbol = "X" | "O";

export interface TicTacToeGameState {
  board: string[]; // 9 squares, "" means empty
  currentPlayer: PlayerSymbol;
  players: { id: string; symbol: PlayerSymbol }[];
  winner: string | null;
  gameOver: boolean;
  scores: { X: number; O: number; draws: number };
}

export function createInitialState(): TicTacToeGameState {
  return {
    board: Array(9).fill(""),
    currentPlayer: "X",
    players: [],
    winner: null,
    gameOver: false,
    scores: { X: 0, O: 0, draws: 0 },
  };
}

/** Check winning conditions. Returns "X" or "O" or null */
export function checkWinner(board: string[]): PlayerSymbol | null {
  const winPatterns = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6],             // diagonals
  ];

  for (const [a, b, c] of winPatterns) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a] as PlayerSymbol;
    }
  }
  return null;
}

/** Check if the board is a draw (all filled, no winner) */
export function checkDraw(board: string[]): boolean {
  return board.every((cell) => cell !== "");
}

/** Reset the game state inside a room for a rematch */
export function resetGameState(state: TicTacToeGameState): TicTacToeGameState {
  return {
    ...state,
    board: Array(9).fill(""),
    currentPlayer: "X",
    winner: null,
    gameOver: false,
  };
}
