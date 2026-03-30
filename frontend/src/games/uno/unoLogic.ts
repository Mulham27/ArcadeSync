// games/uno/unoLogic.ts
// Pure functions implementing full real UNO rules.

import type { UnoCard, UnoCardValue, UnoColor, UnoGameState, UnoPlayer } from "./unoTypes";

// ── Deck Construction ──────────────────────────────────────────────────────────

const NUMBER_VALUES: UnoCardValue[] = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const ACTION_VALUES: UnoCardValue[] = ["skip", "reverse", "draw2"];
const COLORS: UnoColor[] = ["red", "blue", "green", "yellow"];

let _idCounter = 0;
function makeCard(color: UnoColor, value: UnoCardValue, suffix = "a"): UnoCard {
  return { id: `${++_idCounter}-${color}-${value}-${suffix}`, color, value };
}

export function buildDeck(): UnoCard[] {
  _idCounter = 0;
  const deck: UnoCard[] = [];

  for (const color of COLORS) {
    // One "0" per color
    deck.push(makeCard(color, "0"));
    // Two of each 1-9 and action cards
    for (const val of [...NUMBER_VALUES.slice(1), ...ACTION_VALUES]) {
      deck.push(makeCard(color, val, "a"));
      deck.push(makeCard(color, val, "b"));
    }
  }
  // 4 Wild + 4 Wild Draw Four
  for (let i = 0; i < 4; i++) {
    deck.push(makeCard("wild", "wild", String(i)));
    deck.push(makeCard("wild", "wild4", String(i)));
  }

  return deck; // 108 cards total
}

// Fisher-Yates shuffle (returns a new array)
export function shuffleDeck(deck: UnoCard[]): UnoCard[] {
  const d = [...deck];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// Deal 7 cards to each player; the remaining cards form the draw pile.
// Returns the starting top card (skip action cards and wilds for first card).
export function dealInitialState(
  playerNames: string[],
  humanIndices: number[]
): Pick<UnoGameState, "players" | "deck" | "discardPile" | "currentColor"> {
  let deck = shuffleDeck(buildDeck());

  const players: UnoPlayer[] = playerNames.map((name, i) => ({
    id: i,
    name,
    hand: [],
    isHuman: humanIndices.includes(i),
    calledUno: false,
    score: 0,
  }));

  // Deal 7 cards each
  for (let card = 0; card < 7; card++) {
    for (const player of players) {
      player.hand.push(deck.pop()!);
    }
  }

  // Flip top card — must be a number card to start
  let topCard: UnoCard;
  do {
    topCard = deck.pop()!;
    if (topCard.color === "wild" || topCard.value !== topCard.value.replace(/\D/, "") && isNaN(Number(topCard.value))) {
      // Put wildcards or action cards at bottom and draw next
      deck.unshift(topCard);
    } else {
      break;
    }
  } while (true);

  return {
    players,
    deck,
    discardPile: [topCard],
    currentColor: topCard.color as UnoColor,
  };
}

// ── Card Playability ───────────────────────────────────────────────────────────

export function isPlayable(card: UnoCard, topCard: UnoCard, currentColor: UnoColor): boolean {
  if (card.color === "wild") return true;           // Wild & Wild+4 always playable
  if (card.color === currentColor) return true;     // Color match
  if (card.value === topCard.value) return true;    // Value/symbol match
  return false;
}

export function getPlayableCards(hand: UnoCard[], topCard: UnoCard, currentColor: UnoColor): UnoCard[] {
  return hand.filter(c => isPlayable(c, topCard, currentColor));
}

// ── State Mutation Helpers ─────────────────────────────────────────────────────

// Draw `count` cards from deck into the player's hand.
// Reshuffles discard pile into deck if deck runs out.
export function drawCards(state: UnoGameState, playerId: number, count: number): UnoGameState {
  const s = deepClone(state);
  let { deck, discardPile } = s;
  const player = s.players[playerId];

  for (let i = 0; i < count; i++) {
    if (deck.length === 0) {
      if (discardPile.length <= 1) break; // nothing left
      const top = discardPile[discardPile.length - 1];
      deck = shuffleDeck(discardPile.slice(0, -1));
      s.discardPile = [top];
    }
    player.hand.push(deck.pop()!);
  }

  s.deck = deck;
  return s;
}

// Advance to the next player, respecting direction.
export function nextPlayerIndex(state: UnoGameState, skip = 0): number {
  const n = state.players.length;
  return ((state.currentPlayerIndex + state.direction * (1 + skip)) % n + n) % n;
}

// ── Apply Card Effect ──────────────────────────────────────────────────────────

export interface PlayResult {
  state: UnoGameState;
  requiresColorPick: boolean; // true when Wild played by human
}

export function playCard(
  state: UnoGameState,
  playerId: number,
  cardId: string,
  chosenColor?: UnoColor // for wild cards
): PlayResult {
  let s = deepClone(state);
  const player = s.players[playerId];

  const cardIdx = player.hand.findIndex(c => c.id === cardId);
  if (cardIdx === -1) return { state: s, requiresColorPick: false };

  const card = player.hand[cardIdx];
  player.hand.splice(cardIdx, 1);
  s.discardPile.push(card);
  player.calledUno = false;

  // Check win condition
  if (player.hand.length === 0) {
    s.phase = "game_over";
    s.winner = playerId;
    player.score += 1;
    s.lastAction = `🏆 ${player.name} played their last card and wins!`;
    return { state: s, requiresColorPick: false };
  }

  let requiresColorPick = false;

  switch (card.value) {
    case "skip": {
      const skipped = nextPlayerIndex(s);
      s.lastAction = `⊘ ${player.name} played Skip — ${s.players[skipped].name} loses a turn!`;
      s.currentPlayerIndex = nextPlayerIndex(s, 1); // skip one extra
      break;
    }
    case "reverse": {
      if (s.players.length === 2) {
        // In a 2-player game, Reverse acts like Skip
        s.lastAction = `↺ ${player.name} played Reverse (acts as Skip in 2P)!`;
        s.currentPlayerIndex = nextPlayerIndex(s, 1);
      } else {
        s.direction = (s.direction * -1) as 1 | -1;
        s.lastAction = `↺ ${player.name} reversed the direction!`;
        s.currentPlayerIndex = nextPlayerIndex(s);
      }
      break;
    }
    case "draw2": {
      const victim = nextPlayerIndex(s);
      s.lastAction = `+2 ${player.name} played Draw Two on ${s.players[victim].name}!`;
      s = drawCards(s, victim, 2);
      s.currentPlayerIndex = nextPlayerIndex(s, 1); // skip victim's turn
      break;
    }
    case "wild": {
      if (chosenColor) {
        s.currentColor = chosenColor;
        s.lastAction = `🌈 ${player.name} played Wild and chose ${chosenColor}!`;
        s.currentPlayerIndex = nextPlayerIndex(s);
      } else {
        requiresColorPick = true;
        s.phase = "picking_color";
        s.lastAction = `🌈 ${player.name} played Wild — choose a color…`;
      }
      break;
    }
    case "wild4": {
      if (chosenColor) {
        const victim = nextPlayerIndex(s);
        s.currentColor = chosenColor;
        s.lastAction = `🔥 ${player.name} played Wild Draw Four on ${s.players[victim].name} with ${chosenColor}!`;
        s = drawCards(s, victim, 4);
        s.currentPlayerIndex = nextPlayerIndex(s, 1);
      } else {
        requiresColorPick = true;
        s.phase = "picking_color";
        s.lastAction = `🔥 ${player.name} played Wild Draw Four — choose a color…`;
      }
      break;
    }
    default: {
      // Number card
      s.currentColor = card.color;
      s.lastAction = `${player.name} played ${card.color} ${card.value}`;
      s.currentPlayerIndex = nextPlayerIndex(s);
      break;
    }
  }

  if (!requiresColorPick && s.phase !== "game_over") {
    s.phase = "playing";
  }

  return { state: s, requiresColorPick };
}

// Choose color after playing a Wild
export function chooseColor(state: UnoGameState, color: UnoColor): UnoGameState {
  const s = deepClone(state);
  const topCard = s.discardPile[s.discardPile.length - 1];
  s.currentColor = color;

  if (topCard.value === "wild4") {
    // Draw 4 cards for next player, skip them
    const victim = nextPlayerIndex(s);
    const afterDraw = drawCards(s, victim, 4);
    afterDraw.currentPlayerIndex = nextPlayerIndex(afterDraw, 1);
    afterDraw.phase = "playing";
    afterDraw.lastAction = `🔥 ${color.charAt(0).toUpperCase() + color.slice(1)} chosen — ${s.players[victim].name} draws 4 and is skipped!`;
    return afterDraw;
  } else {
    s.currentPlayerIndex = nextPlayerIndex(s);
    s.phase = "playing";
    s.lastAction = `🌈 ${color.charAt(0).toUpperCase() + color.slice(1)} chosen!`;
    return s;
  }
}

// Called when a player draws a card voluntarily (no playable cards)
// Returns [newState, drawnCard]
export function forceDraw(state: UnoGameState, playerId: number): [UnoGameState, UnoCard] {
  let s = drawCards(state, playerId, 1);
  const player = s.players[playerId];
  const drawn = player.hand[player.hand.length - 1];
  s.lastAction = `${player.name} drew a card`;
  return [s, drawn];
}

// Advance turn after a player cannot play (or chose not to play the drawn card)
export function passTurn(state: UnoGameState): UnoGameState {
  const s = deepClone(state);
  s.currentPlayerIndex = nextPlayerIndex(s);
  s.phase = "playing";
  return s;
}

// ── Utility ───────────────────────────────────────────────────────────────────

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function cardLabel(card: UnoCard): string {
  switch (card.value) {
    case "skip":    return "⊘";
    case "reverse": return "↺";
    case "draw2":   return "+2";
    case "wild":    return "🌈";
    case "wild4":   return "+4";
    default:        return card.value;
  }
}

export function colorHex(color: UnoColor): string {
  switch (color) {
    case "red":    return "#ef4444";
    case "blue":   return "#3b82f6";
    case "green":  return "#22c55e";
    case "yellow": return "#eab308";
    case "wild":   return "#a855f7";
  }
}
