// useLocalGame.ts
// Manages Tic-Tac-Toe state for Local Multiplayer (same device, no socket)

import { useState, useCallback } from "react";
import type { Player } from "../types/game";

const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function checkWinner(board: string[]): string | null {
  for (const [a, b, c] of WIN_PATTERNS) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function checkDraw(board: string[]): boolean {
  return board.every((cell) => cell !== "");
}

function freshBoard() {
  return Array<string>(9).fill("");
}

export interface LocalGameState {
  board: string[];
  currentPlayer: Player;
  winner: string | null;
  gameOver: boolean;
  scores: { X: number; O: number; draws: number };
}

export function useLocalGame() {
  const [state, setState] = useState<LocalGameState>({
    board: freshBoard(),
    currentPlayer: "X",
    winner: null,
    gameOver: false,
    scores: { X: 0, O: 0, draws: 0 },
  });

  const makeMove = useCallback((index: number) => {
    setState((prev) => {
      if (prev.gameOver || prev.board[index] !== "") return prev;

      const board = [...prev.board];
      board[index] = prev.currentPlayer;

      const winner = checkWinner(board);
      if (winner) {
        return {
          board,
          currentPlayer: prev.currentPlayer,
          winner,
          gameOver: true,
          scores: { ...prev.scores, [winner]: prev.scores[winner as "X" | "O"] + 1 },
        };
      }
      if (checkDraw(board)) return { ...prev, board, currentPlayer: prev.currentPlayer, winner: "draw", gameOver: true, scores: { ...prev.scores, draws: prev.scores.draws + 1 } };

      return {
        ...prev,
        board,
        currentPlayer: prev.currentPlayer === "X" ? "O" : "X",
        winner: null,
        gameOver: false,
      };
    });
  }, []);

  const restartGame = useCallback(() => {
    setState((prev) => ({
      ...prev,
      board: freshBoard(),
      currentPlayer: "X",
      winner: null,
      gameOver: false,
    }));
  }, []);

  const resetScores = useCallback(() => {
    setState((prev) => ({
      ...prev,
      scores: { X: 0, O: 0, draws: 0 },
    }));
  }, []);

  return { state, makeMove, restartGame, resetScores };
}
