// games/snake/useAISnake.ts
// Player vs AI Snake. Human = P1 (WASD or Arrow keys), AI = P2.

import { useState, useEffect, useCallback, useRef } from "react";
import type { AIDifficulty, Direction } from "@/types/game";
import type { SnakeGameState, SnakePlayer, FoodItem } from "../types";
import { GRID_W, GRID_H, stepSnake, spawnFood, oppositeDir, moveHead, hitWall, hitSnake, bfsNextDir } from "../utils/logic";

const TICK_MS = 180;

function makeSnake(id: number, startX: number, startY: number, dir: Direction, color: string): SnakePlayer {
  return {
    id, direction: dir, alive: true, score: 0, color,
    segments: [
      { x: startX, y: startY },
      { x: startX - (dir === "RIGHT" ? 1 : dir === "LEFT" ? -1 : 0), y: startY - (dir === "DOWN" ? 1 : dir === "UP" ? -1 : 0) },
    ],
  };
}

function freshState(): SnakeGameState {
  const s1 = makeSnake(0, 5, 5, "RIGHT", "#6366f1");
  const s2 = makeSnake(1, 19, 15, "LEFT", "#f43f5e");
  const food: FoodItem[] = [];
  const f = spawnFood([s1, s2], food);
  if (f) food.push(f);
  return { snakes: [s1, s2], food, gridWidth: GRID_W, gridHeight: GRID_H, gameOver: false, winner: null, tick: 0 };
}

function safeDirections(snake: SnakePlayer, allSnakes: SnakePlayer[]): Direction[] {
  const dirs: Direction[] = ["UP", "DOWN", "LEFT", "RIGHT"];
  return dirs.filter(d => {
    if (d === oppositeDir(snake.direction)) return false;
    const next = moveHead(snake.segments[0], d);
    if (hitWall(next)) return false;
    if (hitSnake(next, snake.segments.slice(0, -1))) return false;
    for (const other of allSnakes) {
      if (other.id !== snake.id && other.alive && hitSnake(next, other.segments)) return false;
    }
    return true;
  });
}

function aiDirection(snake: SnakePlayer, food: FoodItem[], allSnakes: SnakePlayer[], difficulty: AIDifficulty): Direction {
  const safe = safeDirections(snake, allSnakes);
  if (safe.length === 0) return snake.direction; // doomed

  if (difficulty === "easy") {
    return safe[Math.floor(Math.random() * safe.length)];
  }

  if (difficulty === "medium") {
    const target = food[0];
    if (!target) return safe[0];
    const dx = target.x - snake.segments[0].x;
    const dy = target.y - snake.segments[0].y;
    const preferred: Direction[] = [];
    if (dx > 0) preferred.push("RIGHT");
    if (dx < 0) preferred.push("LEFT");
    if (dy > 0) preferred.push("DOWN");
    if (dy < 0) preferred.push("UP");
    const valid = preferred.filter(d => safe.includes(d));
    return valid.length > 0 ? valid[0] : safe[0];
  }

  // Hard
  if (food.length === 0) return safe[0];
  const target = food[0];
  const blocked = new Set<string>();
  for (const s of allSnakes) {
    s.segments.slice(0, -1).forEach(seg => blocked.add(`${seg.x},${seg.y}`));
  }
  const head = snake.segments[0];
  const bfsDir = bfsNextDir(head.x, head.y, target.x, target.y, blocked);
  if (bfsDir && safe.includes(bfsDir)) return bfsDir;
  return safe[0];
}

export function useAISnake(difficulty: AIDifficulty) {
  const [state, setState] = useState<SnakeGameState>(freshState);
  
  const p1Dir = useRef<Direction>("RIGHT");
  const p1Next = useRef<Direction>("RIGHT");

  // Keyboard for human (P1)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      let handled = false;
      if ((key === "w" || e.key === "ArrowUp")    && p1Dir.current !== "DOWN")  { p1Next.current = "UP"; handled = true; }
      else if ((key === "s" || e.key === "ArrowDown")  && p1Dir.current !== "UP")    { p1Next.current = "DOWN"; handled = true; }
      else if ((key === "a" || e.key === "ArrowLeft")  && p1Dir.current !== "RIGHT") { p1Next.current = "LEFT"; handled = true; }
      else if ((key === "d" || e.key === "ArrowRight") && p1Dir.current !== "LEFT")  { p1Next.current = "RIGHT"; handled = true; }
      
      if (handled) e.preventDefault();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Game loop
  useEffect(() => {
    if (state.gameOver) return;
    const interval = setInterval(() => {
      setState(prev => {
        if (prev.gameOver) return prev;
        
        // Lock in next direction
        p1Dir.current = p1Next.current;

        const snakes = prev.snakes.map(s => ({
          ...s,
          segments: s.segments.map(seg => ({ ...seg }))
        }));
        const food = [...prev.food];

        // Apply P1
        snakes[0].direction = p1Dir.current;

        // AI logic for P2
        if (snakes[1].alive) {
          snakes[1].direction = aiDirection(snakes[1], food, snakes, difficulty);
        }

        for (let i = 0; i < snakes.length; i++) {
          if (!snakes[i].alive) continue;
          const others = snakes.filter((_, j) => j !== i);
          const { died, ateFoodIdx } = stepSnake(snakes[i], food, others);
          if (died) {
            snakes[i].alive = false;
          } else if (ateFoodIdx >= 0) {
            snakes[i].score++;
            food.splice(ateFoodIdx, 1);
            const nf = spawnFood(snakes, food);
            if (nf) food.push(nf);
          }
        }

        const alive = snakes.filter(s => s.alive);
        if (alive.length <= 1) {
          const winner = alive.length === 1 ? alive[0].id : null;
          return { ...prev, snakes, food, gameOver: true, winner, tick: prev.tick + 1 };
        }
        return { ...prev, snakes, food, tick: prev.tick + 1 };
      });
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [state.gameOver, difficulty]);

  const restart = useCallback(() => {
    p1Dir.current = "RIGHT";
    p1Next.current = "RIGHT";
    setState(freshState());
  }, []);

  return { state, restart };
}
