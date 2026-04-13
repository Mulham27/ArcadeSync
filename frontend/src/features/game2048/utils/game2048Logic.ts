// game2048Logic.ts  (frontend)
// Pure functions — no side effects, used for local/AI modes client-side.

export const GRID_SIZE = 4;

export type Board = number[][];
export type Direction = "up" | "down" | "left" | "right";

export interface MoveResult {
  board: Board;
  score: number;
  moved: boolean;
}

// ─── Board Init ────────────────────────────────────────────────────────────

export function createBoard(): Board {
  const board: Board = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
  return spawnTile(spawnTile(board));
}

// ─── Tile Spawning ─────────────────────────────────────────────────────────

export function spawnTile(board: Board): Board {
  const empty: [number, number][] = [];
  for (let r = 0; r < GRID_SIZE; r++)
    for (let c = 0; c < GRID_SIZE; c++)
      if (board[r][c] === 0) empty.push([r, c]);

  if (empty.length === 0) return board;

  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = board.map(row => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

// ─── Slide Logic ───────────────────────────────────────────────────────────

function slideRow(row: number[]): { row: number[]; score: number } {
  const filtered = row.filter(v => v !== 0);
  let score = 0;

  for (let i = 0; i < filtered.length - 1; i++) {
    if (filtered[i] === filtered[i + 1]) {
      filtered[i] *= 2;
      score += filtered[i];
      filtered.splice(i + 1, 1);
    }
  }

  while (filtered.length < GRID_SIZE) filtered.push(0);
  return { row: filtered, score };
}

// ─── Move ──────────────────────────────────────────────────────────────────

export function applyMove(board: Board, direction: Direction): MoveResult {
  const rotated = rotateTo(board, direction);
  let totalScore = 0;
  let moved = false;

  const next = rotated.map(row => {
    const before = row.join(",");
    const { row: slid, score } = slideRow(row);
    if (slid.join(",") !== before) moved = true;
    totalScore += score;
    return slid;
  });

  return {
    board: moved ? spawnTile(rotateFrom(next, direction)) : board,
    score: totalScore,
    moved,
  };
}

// ─── Win / Loss Checks ─────────────────────────────────────────────────────

export function hasWon(board: Board): boolean {
  return board.some(row => row.some(v => v >= 2048));
}

export function hasLost(board: Board): boolean {
  if (board.some(row => row.includes(0))) return false;

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const v = board[r][c];
      if (c < GRID_SIZE - 1 && board[r][c + 1] === v) return false;
      if (r < GRID_SIZE - 1 && board[r + 1][c] === v) return false;
    }
  }
  return true;
}

// ─── Rotation Helpers ──────────────────────────────────────────────────────

function transpose(board: Board): Board {
  return board[0].map((_, c) => board.map(row => row[c]));
}

function reverseRows(board: Board): Board {
  return board.map(row => [...row].reverse());
}

function rotateTo(board: Board, direction: Direction): Board {
  switch (direction) {
    case "left":  return board.map(row => [...row]);
    case "right": return reverseRows(board);
    case "up":    return transpose(board);
    case "down":  return reverseRows(transpose(board));
  }
}

function rotateFrom(board: Board, direction: Direction): Board {
  switch (direction) {
    case "left":  return board;
    case "right": return reverseRows(board);
    case "up":    return transpose(board);
    case "down":  return transpose(reverseRows(board));
  }
}

// ─── AI helper (used client-side for offline AI mode) ─────────────────────

export function aiPickDirection(board: Board, difficulty: string): Direction {
  const preferred: Direction[] = ["up", "left", "down", "right"];

  if (difficulty === "hard") {
    let bestDir: Direction = preferred[0];
    let bestScore = -1;
    for (const dir of preferred) {
      const { moved, score, board: next } = applyMove(board, dir);
      if (!moved) continue;
      const empty = next.flat().filter(v => v === 0).length;
      const val = score + empty * 4;
      if (val > bestScore) { bestScore = val; bestDir = dir; }
    }
    return bestDir;
  }

  for (const dir of preferred) {
    const { moved } = applyMove(board, dir);
    if (moved) return dir;
  }
  return preferred[0];
}
