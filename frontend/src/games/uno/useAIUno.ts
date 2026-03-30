// games/uno/useAIUno.ts
// Hook for 1 Human vs AI UNO. AI turns execute automatically with a delay.

import { useState, useCallback, useEffect, useRef } from "react";
import type { UnoGameState, UnoColor } from "./unoTypes";
import type { AIDifficulty } from "../../types/game";
import { dealInitialState, playCard, chooseColor, forceDraw, passTurn, getPlayableCards } from "./unoLogic";
import { decideAIMove } from "./unoAI";

const AI_DELAY_MS = 200; // ms before AI acts

function makeInitialState(difficulty: AIDifficulty): UnoGameState {
  const names = ["You", `AI (${difficulty})`];
  const { players, deck, discardPile, currentColor } = dealInitialState(names, [0]);
  return {
    players,
    deck,
    discardPile,
    currentColor,
    currentPlayerIndex: 0,
    direction: 1,
    phase: "playing",
    pendingDrawCount: 0,
    lastAction: "📤 Game started! You go first.",
    winner: null,
    roundsPlayed: 0,
  };
}

export function useAIUno(difficulty: AIDifficulty) {
  const [state, setState] = useState<UnoGameState>(() => makeInitialState(difficulty));
  const [drawnCard, setDrawnCard] = useState<string | null>(null);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const aiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const AI_INDEX = 1;

  // ── AI auto-play ─────────────────────────────────────────────────────────────
  useEffect(() => {
    // Key off raw state values so React reliably detects changes
    if (state.currentPlayerIndex !== AI_INDEX || state.phase !== "playing" || state.winner !== null) return;
    setIsAIThinking(true);

    aiTimerRef.current = setTimeout(() => {
      setState(prev => {
        if (prev.currentPlayerIndex !== AI_INDEX || prev.phase !== "playing" || prev.winner !== null) return prev;

        const decision = decideAIMove(prev, AI_INDEX, difficulty);

        if (decision.cardId === null) {
          // AI has no playable cards — draw one
          const [afterDraw, drawnCard] = forceDraw(prev, AI_INDEX);
          // Check if the drawn card is now playable
          const topCard = afterDraw.discardPile[afterDraw.discardPile.length - 1];
          const playableAfterDraw = getPlayableCards([drawnCard], topCard, afterDraw.currentColor);
          if (playableAfterDraw.length > 0) {
            // Play the drawn card
            const chosenColor = drawnCard.color === "wild" ? decision.chosenColor : undefined;
            const { state: next } = playCard(afterDraw, AI_INDEX, drawnCard.id, chosenColor);
            setIsAIThinking(false);
            return next;
          }
          // Cannot play — pass turn
          const afterPass = passTurn(afterDraw);
          setIsAIThinking(false);
          return afterPass;
        } else {
          const { state: next } = playCard(prev, AI_INDEX, decision.cardId, decision.chosenColor);
          setIsAIThinking(false);
          return next;
        }
      });
    }, AI_DELAY_MS);

    return () => {
      if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentPlayerIndex, state.phase, state.winner, difficulty]);

  // ── Human actions ─────────────────────────────────────────────────────────────
  const handlePlayCard = useCallback((cardId: string, chosenColorArg?: UnoColor) => {
    setState(prev => {
      if (prev.currentPlayerIndex !== 0) return prev;
      const { state: next, requiresColorPick } = playCard(prev, 0, cardId, chosenColorArg);
      if (!requiresColorPick) setDrawnCard(null);
      return next;
    });
  }, []);

  const handleChooseColor = useCallback((color: UnoColor) => {
    setState(prev => chooseColor(prev, color));
    setDrawnCard(null);
  }, []);

  const handleDraw = useCallback(() => {
    setState(prev => {
      if (prev.currentPlayerIndex !== 0) return prev;
      const [next, drawn] = forceDraw(prev, 0);
      setDrawnCard(drawn.id);
      return next;
    });
  }, []);

  const handlePass = useCallback(() => {
    setState(prev => {
      if (prev.currentPlayerIndex !== 0) return prev;
      return passTurn(prev);
    });
    setDrawnCard(null);
  }, []);

  const handleCallUno = useCallback(() => {
    setState(prev => {
      const s = { ...prev, players: prev.players.map((p, i) =>
        i === 0 ? { ...p, calledUno: true } : p
      )};
      s.lastAction = "🎴 You call UNO!";
      return s;
    });
  }, []);

  const restart = useCallback(() => {
    if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
    setIsAIThinking(false);
    setState(prev => {
      const fresh = makeInitialState(difficulty);
      fresh.players = fresh.players.map((p, i) => ({
        ...p,
        score: prev.players[i]?.score ?? 0,
      }));
      fresh.roundsPlayed = prev.roundsPlayed + 1;
      return fresh;
    });
    setDrawnCard(null);
  }, [difficulty]);

  return {
    state,
    drawnCard,
    isAIThinking,
    handlePlayCard,
    handleChooseColor,
    handleDraw,
    handlePass,
    handleCallUno,
    restart,
  };
}
