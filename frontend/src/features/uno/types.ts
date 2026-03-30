// games/uno/unoTypes.ts
// All TypeScript types specific to the UNO game.

export type UnoColor = "red" | "blue" | "green" | "yellow" | "wild";

export type UnoCardValue =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "skip" | "reverse" | "draw2"
  | "wild" | "wild4";

export interface UnoCard {
  id: string;           // unique id e.g. "red-5-a"
  color: UnoColor;
  value: UnoCardValue;
}

export interface UnoPlayer {
  id: number;
  name: string;
  hand: UnoCard[];
  isHuman: boolean;
  calledUno: boolean;   // true if player called UNO this turn
  score: number;        // cumulative wins
}

export type UnoPhase =
  | "dealing"
  | "playing"
  | "picking_color"     // human just played a Wild
  | "draw_challenge"    // previous player played Wild+4; current player decides to challenge or draw
  | "game_over";

export interface UnoGameState {
  players: UnoPlayer[];
  deck: UnoCard[];
  discardPile: UnoCard[];
  currentPlayerIndex: number;
  direction: 1 | -1;         // 1 = clockwise, -1 = counter-clockwise
  currentColor: UnoColor;
  phase: UnoPhase;
  pendingDrawCount: number;  // stacked +2/+4 draws waiting for resolution
  lastAction: string;        // human-readable description of last action
  winner: number | null;     // player id
  roundsPlayed: number;
}
