import { useState, useCallback } from "react";
import type { TicTacToeGameState } from "../types";
import { checkWinnerLocal, checkDrawLocal } from "../utils/aiEngine";

function freshBoard() {
  return Array<string>(9).fill("");
}

export function useLocalGame() {
  const [state, setState] = useState<TicTacToeGameState>({
    board: freshBoard(),
    currentPlayer: "X",
    players: [],
    winner: null,
    gameOver: false,
    scores: { X: 0, O: 0, draws: 0 },
  });

  const makeMove = useCallback((index: number) => {
    setState((prev) => {
      if (prev.gameOver || prev.board[index] !== "") return prev;

      const board = [...prev.board];
      board[index] = prev.currentPlayer;

      const winner = checkWinnerLocal(board);
      if (winner) {
        return {
          ...prev,
          board,
          winner,
          gameOver: true,
          scores: { ...prev.scores, [winner]: prev.scores[winner as "X" | "O"] + 1 },
        };
      }
      if (checkDrawLocal(board)) return { ...prev, board, winner: "draw", gameOver: true, scores: { ...prev.scores, draws: prev.scores.draws + 1 } };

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
