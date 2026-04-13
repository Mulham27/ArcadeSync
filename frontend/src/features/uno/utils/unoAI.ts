// games/uno/unoAI.ts
// AI decision engine for UNO with Easy / Medium / Hard difficulty.

import type { UnoCard, UnoColor, UnoGameState, UnoPlayer } from "../types";
import type { AIDifficulty } from "@/types/game";
import { getPlayableCards } from "./unoLogic";

export interface AIDecision {
  cardId: string | null;   // null = draw a card
  chosenColor?: UnoColor;  // set when playing a wild
}

// Determine the best color to call for a wild card (most represented in hand)
function bestColorFromHand(hand: UnoCard[]): UnoColor {
  const counts: Record<string, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const c of hand) {
    if (c.color !== "wild") counts[c.color]++;
  }
  return (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "red") as UnoColor;
}

function isWild(card: UnoCard): boolean {
  return card.color === "wild";
}

function isActionCard(card: UnoCard): boolean {
  return ["skip", "reverse", "draw2", "wild4"].includes(card.value);
}

// ── Easy AI ───────────────────────────────────────────────────────────────────
// Just plays the first valid card it finds.
function easyDecide(hand: UnoCard[], playable: UnoCard[]): AIDecision {
  if (playable.length === 0) return { cardId: null };
  const card = playable[0];
  return {
    cardId: card.id,
    chosenColor: isWild(card) ? bestColorFromHand(hand) : undefined,
  };
}

// ── Medium AI ─────────────────────────────────────────────────────────────────
// Prefers action cards; saves Wild Draw 4 for last resort.
function mediumDecide(hand: UnoCard[], playable: UnoCard[]): AIDecision {
  if (playable.length === 0) return { cardId: null };

  // Sort: non-wild actions first, then numbers, then wilds last
  const sorted = [...playable].sort((a, b) => {
    const aScore = isWild(a) ? 2 : isActionCard(a) ? 0 : 1;
    const bScore = isWild(b) ? 2 : isActionCard(b) ? 0 : 1;
    return aScore - bScore;
  });

  const card = sorted[0];
  return {
    cardId: card.id,
    chosenColor: isWild(card) ? bestColorFromHand(hand) : undefined,
  };
}

// ── Hard AI ───────────────────────────────────────────────────────────────────
// Strategic: targets dangerous opponents (fewest cards), hoards Wild+4.
function hardDecide(
  hand: UnoCard[],
  playable: UnoCard[],
  state: UnoGameState,
  aiIndex: number
): AIDecision {
  if (playable.length === 0) return { cardId: null };

  // Find the most dangerous opponent (smallest hand that isn't the AI)
  const danger = state.players
    .filter((p: UnoPlayer) => p.id !== aiIndex)
    .sort((a: UnoPlayer, b: UnoPlayer) => a.hand.length - b.hand.length)[0];

  const isDangerous = danger && danger.hand.length <= 3;

  // Prioritize based on situation
  const sorted = [...playable].sort((a, b) => {
    function score(c: UnoCard): number {
      if (c.value === "wild4") return isDangerous ? 0 : 3;  // save unless desperate
      if (c.value === "wild")  return isDangerous ? 1 : 4;
      if (isActionCard(c))     return isDangerous ? 2 : 1;  // use actions to stall
      return 2; // numbers are middle priority
    }
    return score(a) - score(b);
  });

  const card = sorted[0];
  return {
    cardId: card.id,
    chosenColor: isWild(card) ? bestColorFromHand(hand) : undefined,
  };
}

// ── Public API ────────────────────────────────────────────────────────────────

export function decideAIMove(
  state: UnoGameState,
  aiPlayerIndex: number,
  difficulty: AIDifficulty
): AIDecision {
  const player = state.players[aiPlayerIndex];
  const topCard = state.discardPile[state.discardPile.length - 1];
  const playable = getPlayableCards(player.hand, topCard, state.currentColor);

  switch (difficulty) {
    case "easy":   return easyDecide(player.hand, playable);
    case "medium": return mediumDecide(player.hand, playable);
    case "hard":   return hardDecide(player.hand, playable, state, aiPlayerIndex);
    default:       return easyDecide(player.hand, playable);
  }
}
