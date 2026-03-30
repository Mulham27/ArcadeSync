// game.ts — Shared TypeScript types for frontend

export type Player = "X" | "O";
export type GameMode = "online" | "local" | "ai";
export type AIDifficulty = "easy" | "medium" | "hard";
export type GameType = "tictactoe" | "snake" | "pacman" | "uno" | "2048";

export interface PlayerEntry {
  id: string;
  symbol: Player;
}

// ── Tic-Tac-Toe ──────────────────────────────────
export interface TicTacToeGameState {
  board: string[];
  currentPlayer: Player;
  players: PlayerEntry[];
  winner: string | null;
  gameOver: boolean;
  scores: { X: number; O: number; draws: number };
}

// ── App phase ─────────────────────────────────────
export type AppPhase =
  | "game_select"       // Choose which game
  | "mode_select"       // Choose Online / Local / AI
  | "difficulty_select" // Choose AI difficulty
  | "symbol_select"     // Choose X or O (TTT only)
  | "lobby"             // Online: create/join room
  | "waiting"           // Online: waiting for 2nd player
  | "playing"           // Game in progress
  | "over";             // Game ended

// ── Snake Types ───────────────────────────────────
export type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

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

// ── Pac-Man Types ─────────────────────────────────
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
