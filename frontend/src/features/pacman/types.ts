// features/pacman/types.ts
import type { Direction } from "@/types/game";

export type GhostName = "Blinky" | "Pinky" | "Inky" | "Clyde";

export interface Position {
  x: number;
  y: number;
}

export interface Ghost {
  name: GhostName;
  pos: Position;
  color: string;
  frightened: boolean;
  alive: boolean;
  controllable?: boolean; // for local P2
}

export interface PacManGameState {
  pacmanPos: Position;
  pacmanDir: Direction;
  ghosts: Ghost[];
  dots: boolean[][];          // grid of remaining dots
  powerPellets: boolean[];    // 4 corner power pellets
  score: number;
  lives: number;
  gameOver: boolean;
  won: boolean;
  frightTimer: number;        // ticks remaining for frightened mode
}
