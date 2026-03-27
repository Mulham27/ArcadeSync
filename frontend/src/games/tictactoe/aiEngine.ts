// games/tictactoe/aiEngine.ts
// Pure utility – no React. Returns the best move index for the AI.

import type { AIDifficulty } from "../../types/game";

const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function emptyIndices(board: string[]): number[] {
  return board.reduce<number[]>((acc, cell, i) => {
    if (cell === "") acc.push(i);
    return acc;
  }, []);
}

function checkWinner(board: string[]): string | null {
  for (const [a, b, c] of WIN_PATTERNS) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function randomMove(board: string[]): number {
  const empty = emptyIndices(board);
  return empty[Math.floor(Math.random() * empty.length)];
}

function findWinningMove(board: string[], symbol: string): number {
  for (const idx of emptyIndices(board)) {
    const copy = [...board];
    copy[idx] = symbol;
    if (checkWinner(copy) === symbol) return idx;
  }
  return -1;
}

function mediumMove(board: string[], aiSymbol: string): number {
  const humanSymbol = aiSymbol === "X" ? "O" : "X";
  if (Math.random() < 0.5) {
    const win = findWinningMove(board, aiSymbol);
    if (win !== -1) return win;
    const block = findWinningMove(board, humanSymbol);
    if (block !== -1) return block;
  }
  return randomMove(board);
}

function minimax(board: string[], isMaximizing: boolean, alpha: number, beta: number, depth: number, aiSymbol: string): number {
  const humanSymbol = aiSymbol === "X" ? "O" : "X";
  const winner = checkWinner(board);
  if (winner === aiSymbol) return 10 - depth;
  if (winner === humanSymbol) return depth - 10;
  const empty = emptyIndices(board);
  if (empty.length === 0) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (const idx of empty) {
      board[idx] = aiSymbol;
      best = Math.max(best, minimax(board, false, alpha, beta, depth + 1, aiSymbol));
      board[idx] = "";
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const idx of empty) {
      board[idx] = humanSymbol;
      best = Math.min(best, minimax(board, true, alpha, beta, depth + 1, aiSymbol));
      board[idx] = "";
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

function hardMove(board: string[], aiSymbol: string): number {
  const empty = emptyIndices(board);
  let bestScore = -Infinity;
  let bestIdx = empty[0];
  for (const idx of empty) {
    board[idx] = aiSymbol;
    const score = minimax(board, false, -Infinity, Infinity, 0, aiSymbol);
    board[idx] = "";
    if (score > bestScore) { bestScore = score; bestIdx = idx; }
  }
  return bestIdx;
}

export function getBestMove(board: string[], difficulty: AIDifficulty, aiSymbol: string = "O"): number {
  const copy = [...board];
  switch (difficulty) {
    case "easy":   return randomMove(copy);
    case "medium": return mediumMove(copy, aiSymbol);
    case "hard":   return hardMove(copy, aiSymbol);
  }
}
