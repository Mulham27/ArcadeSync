// games/snake/logic.ts
// Pure stateless helpers for the Snake game

import type { Direction } from "@/types/game";
import type { SnakeSegment, FoodItem, SnakePlayer } from "../types";

export const GRID_W = 25;
export const GRID_H = 20;

export function moveHead(head: SnakeSegment, dir: Direction): SnakeSegment {
  const moves: Record<Direction, SnakeSegment> = {
    UP:    { x: head.x,     y: head.y - 1 },
    DOWN:  { x: head.x,     y: head.y + 1 },
    LEFT:  { x: head.x - 1, y: head.y     },
    RIGHT: { x: head.x + 1, y: head.y     },
  };
  return moves[dir];
}

export function hitWall(seg: SnakeSegment): boolean {
  return seg.x < 0 || seg.x >= GRID_W || seg.y < 0 || seg.y >= GRID_H;
}

export function hitSelf(head: SnakeSegment, body: SnakeSegment[]): boolean {
  return body.some(s => s.x === head.x && s.y === head.y);
}

export function hitSnake(head: SnakeSegment, snake: SnakeSegment[]): boolean {
  return snake.some(s => s.x === head.x && s.y === head.y);
}

export function eatsFood(head: SnakeSegment, food: FoodItem[]): number {
  return food.findIndex(f => f.x === head.x && f.y === head.y);
}

export function spawnFood(snakes: SnakePlayer[], existing: FoodItem[]): FoodItem | null {
  const occupied = new Set<string>();
  for (const s of snakes) s.segments.forEach(seg => occupied.add(`${seg.x},${seg.y}`));
  existing.forEach(f => occupied.add(`${f.x},${f.y}`));

  const candidates: FoodItem[] = [];
  for (let x = 0; x < GRID_W; x++) {
    for (let y = 0; y < GRID_H; y++) {
      if (!occupied.has(`${x},${y}`)) candidates.push({ x, y });
    }
  }
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function oppositeDir(d: Direction): Direction {
  const map: Record<Direction, Direction> = { UP: "DOWN", DOWN: "UP", LEFT: "RIGHT", RIGHT: "LEFT" };
  return map[d];
}

/** Advance a single snake one step. Returns true if ate food (caller must handle grow). */
export function stepSnake(
  snake: SnakePlayer,
  food: FoodItem[],
  otherSnakes: SnakePlayer[]
): { died: boolean; ateFoodIdx: number } {
  const newHead = moveHead(snake.segments[0], snake.direction);

  // Collision checks
  if (hitWall(newHead)) return { died: true, ateFoodIdx: -1 };
  if (hitSelf(newHead, snake.segments.slice(0, -1))) return { died: true, ateFoodIdx: -1 };
  for (const other of otherSnakes) {
    if (other.alive && hitSnake(newHead, other.segments)) return { died: true, ateFoodIdx: -1 };
  }

  const ateFoodIdx = eatsFood(newHead, food);
  // Move: prepend new head
  snake.segments.unshift(newHead);
  // If didn't eat, remove tail
  if (ateFoodIdx === -1) snake.segments.pop();

  return { died: false, ateFoodIdx };
}

/** BFS from (sx,sy) to (tx,ty) avoiding blocked cells. Returns next direction or null. */
export function bfsNextDir(
  sx: number, sy: number,
  tx: number, ty: number,
  blocked: Set<string>
): Direction | null {
  type State = { x: number; y: number; dir: Direction | null; path: Direction[] };
  const queue: State[] = [{ x: sx, y: sy, dir: null, path: [] }];
  const visited = new Set<string>([`${sx},${sy}`]);
  const dirs: { d: Direction; dx: number; dy: number }[] = [
    { d: "UP", dx: 0, dy: -1 }, { d: "DOWN", dx: 0, dy: 1 },
    { d: "LEFT", dx: -1, dy: 0 }, { d: "RIGHT", dx: 1, dy: 0 },
  ];

  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.x === tx && cur.y === ty) return cur.path[0] ?? null;
    for (const { d, dx, dy } of dirs) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H) continue;
      if (blocked.has(key) || visited.has(key)) continue;
      visited.add(key);
      queue.push({ x: nx, y: ny, dir: d, path: cur.path.length === 0 ? [d] : cur.path });
    }
  }
  return null; // no path found
}
