export type GameMode = "online" | "local" | "ai";
export type AIDifficulty = "easy" | "medium" | "hard";
export type GameType = "tictactoe" | "snake" | "pacman" | "uno" | "2048";

// ── Tic-Tac-Toe ──────────────────────────────────
// Moved to features/tictactoe/types.ts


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

// ── Snake Types ───────────────────────────────────
// Moved to features/snake/types.ts


// ── Pac-Man Types ─────────────────────────────────
// ── Pac-Man Types ─────────────────────────────────
// Moved to features/pacman/types.ts

