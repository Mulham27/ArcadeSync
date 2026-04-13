// games/pacman/logic.ts
// Maze definition, constants, and pure helpers for Pac-Man

import type { Direction } from "@/types/game";
import type { Position, Ghost, GhostName } from "../types";

// ── Maze layout (21 wide × 21 tall) ──────────────────────────────────────────
// '#' = wall, '.' = dot, 'o' = power pellet, ' ' = open path
export const MAZE_TEMPLATE: string[] = [
  "###################",
  "#........#........#",
  "#o##.###.#.###.##o#",
  "#.................#",
  "#.##.#.#####.#.##.#",
  "#....#...#...#....#",
  "####.### # ###.####",
  "####.#   G   #.####",
  "####.# ##### #.####",
  "     .       .     ",
  "####.# ##### #.####",
  "####.#       #.####",
  "####.# ##### #.####",
  "#........#........#",
  "#.##.###.#.###.##.#",
  "#o.#.....P.....#.o#",
  "##.#.#.#####.#.#.##",
  "#....#...#...#....#",
  "#.######.#.######.#",
  "#.................#",
  "###################",
];

export const MAZE_H = MAZE_TEMPLATE.length;
export const MAZE_W = MAZE_TEMPLATE[0].length;
export const CELL_SIZE = 24; // px

export function buildDotGrid(maze: string[]): boolean[][] {
  return maze.map(row => row.split("").map(c => c === "." || c === "o"));
}

export function buildPowerPellets(maze: string[]): Position[] {
  const pos: Position[] = [];
  maze.forEach((row, y) => row.split("").forEach((c, x) => { if (c === "o") pos.push({ x, y }); }));
  return pos;
}

export function findPacmanStart(maze: string[]): Position {
  for (let y = 0; y < maze.length; y++) {
    const x = maze[y].indexOf("P");
    if (x !== -1) return { x, y };
  }
  return { x: 9, y: 15 };
}

export function findGhostStart(maze: string[]): Position {
  for (let y = 0; y < maze.length; y++) {
    const x = maze[y].indexOf("G");
    if (x !== -1) return { x, y };
  }
  return { x: 9, y: 9 };
}

export function isWall(maze: string[], x: number, y: number): boolean {
  if (x < 0 || x >= MAZE_W || y < 0 || y >= MAZE_H) return true;
  return maze[y][x] === "#";
}

export function applyDir(pos: Position, dir: Direction): Position {
  const deltas: Record<Direction, Position> = {
    UP:    { x: pos.x,     y: pos.y - 1 },
    DOWN:  { x: pos.x,     y: pos.y + 1 },
    LEFT:  { x: pos.x - 1, y: pos.y     },
    RIGHT: { x: pos.x + 1, y: pos.y     },
  };
  return deltas[dir];
}

export const GHOST_META: { name: GhostName; color: string }[] = [
  { name: "Blinky", color: "#ef4444" },
  { name: "Pinky",  color: "#f472b6" },
  { name: "Inky",   color: "#22d3ee" },
  { name: "Clyde",  color: "#f97316" },
];

export function makeGhosts(startPos: Position): Ghost[] {
  return GHOST_META.map(({ name, color }, i) => ({
    name, color,
    pos: { x: startPos.x + (i % 2), y: startPos.y + Math.floor(i / 2) },
    frightened: false,
    alive: true,
  }));
}

/** BFS to find next step from ghost to target, avoiding walls */
export function bfsStep(maze: string[], from: Position, to: Position): Direction | null {
  type Node = { pos: Position; firstDir: Direction | null };
  const queue: Node[] = [{ pos: from, firstDir: null }];
  const visited = new Set<string>([`${from.x},${from.y}`]);
  const dirs: { d: Direction; dx: number; dy: number }[] = [
    { d: "UP", dx: 0, dy: -1 }, { d: "DOWN", dx: 0, dy: 1 },
    { d: "LEFT", dx: -1, dy: 0 }, { d: "RIGHT", dx: 1, dy: 0 },
  ];

  while (queue.length) {
    const { pos, firstDir } = queue.shift()!;
    if (pos.x === to.x && pos.y === to.y) return firstDir;
    for (const { d, dx, dy } of dirs) {
      const nx = pos.x + dx, ny = pos.y + dy;
      const key = `${nx},${ny}`;
      if (isWall(maze, nx, ny) || visited.has(key)) continue;
      visited.add(key);
      queue.push({ pos: { x: nx, y: ny }, firstDir: firstDir ?? d });
    }
  }
  return null;
}

export function randomSafeDir(maze: string[], pos: Position, avoid?: Direction): Direction {
  const all: Direction[] = ["UP", "DOWN", "LEFT", "RIGHT"];
  const safe = all.filter(d => {
    if (d === avoid) return false;
    const n = applyDir(pos, d);
    return !isWall(maze, n.x, n.y);
  });
  if (safe.length === 0) return "UP";
  return safe[Math.floor(Math.random() * safe.length)];
}
