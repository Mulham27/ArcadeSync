// games/uno/useLocalUno.ts
// Hook for Local Multiplayer UNO (2+ human players, same device, turn-based).

import { useState, useCallback } from "react";
import type { UnoGameState, UnoColor } from "../types";
import { dealInitialState, playCard, chooseColor, forceDraw, passTurn } from "../utils/unoLogic";

const PLAYER_NAMES = ["Player 1", "Player 2", "Player 3", "Player 4"];

function makeInitialState(numPlayers: number): UnoGameState {
  const names = PLAYER_NAMES.slice(0, numPlayers);
  const humanIndices = names.map((_, i) => i);
  const { players, deck, discardPile, currentColor } = dealInitialState(names, humanIndices);
  return {
    players,
    deck,
    discardPile,
    currentColor,
    currentPlayerIndex: 0,
    direction: 1,
    phase: "playing",
    pendingDrawCount: 0,
    lastAction: `📤 Game started! ${players[0].name} goes first.`,
    winner: null,
    roundsPlayed: 0,
  };
}

export function useLocalUno(numPlayers = 2) {
  const [state, setState] = useState<UnoGameState>(() => makeInitialState(numPlayers));
  const [drawnCard, setDrawnCard] = useState<string | null>(null);

  const handlePlayCard = useCallback((cardId: string, chosenColorArg?: UnoColor) => {
    setState(prev => {
      const { state: next, requiresColorPick } = playCard(prev, prev.currentPlayerIndex, cardId, chosenColorArg);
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
      const [next, drawn] = forceDraw(prev, prev.currentPlayerIndex);
      setDrawnCard(drawn.id);
      return next;
    });
  }, []);

  const handlePass = useCallback(() => {
    setState(prev => passTurn(prev));
    setDrawnCard(null);
  }, []);

  const handleCallUno = useCallback(() => {
    setState(prev => {
      const s = { ...prev, players: prev.players.map((p, i) =>
        i === prev.currentPlayerIndex ? { ...p, calledUno: true } : p
      )};
      s.lastAction = `🎴 ${prev.players[prev.currentPlayerIndex].name} calls UNO!`;
      return s;
    });
  }, []);

  const restart = useCallback(() => {
    setState(prev => {
      const fresh = makeInitialState(numPlayers);
      // Preserve scores
      fresh.players = fresh.players.map((p, i) => ({
        ...p,
        score: prev.players[i]?.score ?? 0,
      }));
      fresh.roundsPlayed = prev.roundsPlayed + 1;
      fresh.lastAction = `🔄 Round ${fresh.roundsPlayed + 1} started!`;
      return fresh;
    });
    setDrawnCard(null);
  }, [numPlayers]);

  return { state, drawnCard, handlePlayCard, handleChooseColor, handleDraw, handlePass, handleCallUno, restart };
}
