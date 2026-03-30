// features/snake/types.ts
import type { Direction } from "@/types/game";

export interface SnakeSegment {
  x: number;
  y: number;
}

export interface SnakePlayer {
  id: number; // 0 = P1/human, 1 = P2/AI
  segments: SnakeSegment[];
  direction: Direction;
  alive: boolean;
  score: number;
  color: string;
}

export interface FoodItem {
  x: number;
  y: number;
}

export interface SnakeGameState {
  snakes: SnakePlayer[];
  food: FoodItem[];
  gridWidth: number;
  gridHeight: number;
  gameOver: boolean;
  winner: number | null; // player id or null for draw
  tick: number;
}
