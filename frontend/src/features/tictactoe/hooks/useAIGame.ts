// useAIGame.ts
// Manages Tic-Tac-Toe state for Player vs AI.
// Human is always X, AI is always O.

import { useState, useCallback, useEffect, useRef } from "react";
import type { AIDifficulty } from "@/types/game";
import type { TicTacToeGameState, Player } from "../types";
import { getBestMove, checkWinnerLocal, checkDrawLocal } from "../utils/aiEngine";


function freshBoard() {
  return Array<string>(9).fill("");
}

export interface AIGameState extends TicTacToeGameState {
  isAIThinking: boolean;
}


export function useAIGame(difficulty: AIDifficulty, humanSymbol: Player = "X") {
  const [state, setState] = useState<AIGameState>({
    board: freshBoard(),
    currentPlayer: "X",
    players: [],
    winner: null,
    gameOver: false,
    isAIThinking: false,
    scores: { X: 0, O: 0, draws: 0 },
  });

  // Use a ref to hold latest state for effects that need it — sync AFTER render
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });

  // After human moves, or when game starts and AI is X, trigger AI
  useEffect(() => {
    if (state.gameOver || state.currentPlayer === humanSymbol || state.isAIThinking) return;

    // Small delay so the human can see their move before the AI responds
    const delay = difficulty === "hard" ? 400 : 250;

    const timer = setTimeout(() => {
      setState((prev) => {
        if (prev.gameOver || prev.currentPlayer !== (humanSymbol === "X" ? "O" : "X")) return prev;

        const aiSymbol = humanSymbol === "X" ? "O" : "X";
        const aiIndex = getBestMove(prev.board, difficulty, aiSymbol);
        const board = [...prev.board];
        board[aiIndex] = aiSymbol;

        const winner = checkWinnerLocal(board);
        if (winner) return { ...prev, board, winner, gameOver: true, isAIThinking: false, scores: { ...prev.scores, [winner]: prev.scores[winner as "X" | "O"] + 1 } };
        if (checkDrawLocal(board)) return { ...prev, board, winner: "draw", gameOver: true, isAIThinking: false, scores: { ...prev.scores, draws: prev.scores.draws + 1 } };

        return { ...prev, board, currentPlayer: humanSymbol, winner: null, gameOver: false, isAIThinking: false };
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [state.currentPlayer, state.gameOver, difficulty, humanSymbol]); // eslint-disable-line react-hooks/exhaustive-deps

  const makeMove = useCallback((index: number) => {
    setState((prev) => {
      if (prev.gameOver || prev.board[index] !== "" || prev.currentPlayer !== humanSymbol || prev.isAIThinking) return prev;

      const board = [...prev.board];
      board[index] = humanSymbol;

      const nextPlayer = humanSymbol === "X" ? "O" : "X";

      const winner = checkWinnerLocal(board);
      if (winner) return { ...prev, board, winner, gameOver: true, isAIThinking: false, scores: { ...prev.scores, [winner]: prev.scores[winner as "X" | "O"] + 1 } };
      if (checkDrawLocal(board)) return { ...prev, board, winner: "draw", gameOver: true, isAIThinking: false, scores: { ...prev.scores, draws: prev.scores.draws + 1 } };

      return { ...prev, board, currentPlayer: nextPlayer, winner: null, gameOver: false, isAIThinking: false };
    });
  }, [humanSymbol]);

  const restartGame = useCallback(() => {
    setState((prev) => ({ ...prev, board: freshBoard(), currentPlayer: "X", winner: null, gameOver: false, isAIThinking: false }));
  }, []);

  const resetScores = useCallback(() => {
    setState((prev) => ({ ...prev, scores: { X: 0, O: 0, draws: 0 } }));
  }, []);

  return { state, makeMove, restartGame, resetScores };
}
