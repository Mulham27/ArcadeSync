// games/snake/useLocalSnake.ts
// Two-player local Snake. P1 = WASD, P2 = Arrow keys.

import { useState, useEffect, useCallback, useRef } from "react";
import type { Direction } from "@/types/game";
import type { SnakeGameState, SnakePlayer, FoodItem } from "../types";
import { GRID_W, GRID_H, stepSnake, spawnFood } from "../utils/logic";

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
  const s1 = makeSnake(0, 6, 5, "RIGHT", "#6366f1");
  const s2 = makeSnake(1, 18, 15, "LEFT", "#10b981");
  const food: FoodItem[] = [];
  const initialFood = spawnFood([s1, s2], food);
  if (initialFood) food.push(initialFood);
  return { snakes: [s1, s2], food, gridWidth: GRID_W, gridHeight: GRID_H, gameOver: false, winner: null, tick: 0 };
}

export function useLocalSnake() {
  const [state, setState] = useState<SnakeGameState>(freshState);
  const [matchScore, setMatchScore] = useState({ p1: 0, p2: 0 });
  
  // Use refs for the current actual direction AND the buffered next direction
  // to prevent rapid double-key presses from causing self-collison
  const p1Dir = useRef<Direction>("RIGHT");
  const p2Dir = useRef<Direction>("LEFT");
  const p1Next = useRef<Direction>("RIGHT");
  const p2Next = useRef<Direction>("LEFT");

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      let handled = false;

      // P1: W, A, S, D
      if (key === "w") { if (p1Dir.current !== "DOWN") p1Next.current = "UP"; handled = true; }
      else if (key === "s") { if (p1Dir.current !== "UP") p1Next.current = "DOWN"; handled = true; }
      else if (key === "a") { if (p1Dir.current !== "RIGHT") p1Next.current = "LEFT"; handled = true; }
      else if (key === "d") { if (p1Dir.current !== "LEFT") p1Next.current = "RIGHT"; handled = true; }

      // P2: Arrows
      else if (e.key === "ArrowUp")    { if (p2Dir.current !== "DOWN") p2Next.current = "UP"; handled = true; }
      else if (e.key === "ArrowDown")  { if (p2Dir.current !== "UP") p2Next.current = "DOWN"; handled = true; }
      else if (e.key === "ArrowLeft")  { if (p2Dir.current !== "RIGHT") p2Next.current = "LEFT"; handled = true; }
      else if (e.key === "ArrowRight") { if (p2Dir.current !== "LEFT") p2Next.current = "RIGHT"; handled = true; }

      if (handled) e.preventDefault();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Game Loop
  useEffect(() => {
    if (state.gameOver) return;

    const interval = setInterval(() => {
      setState(prev => {
        if (prev.gameOver) return prev;

        // Apply buffered directions
        p1Dir.current = p1Next.current;
        p2Dir.current = p2Next.current;

        const snakes = prev.snakes.map(s => ({
          ...s,
          direction: s.id === 0 ? p1Dir.current : p2Dir.current,
          segments: s.segments.map(seg => ({ ...seg })),
        }));
        const food = [...prev.food];

        for (let i = 0; i < snakes.length; i++) {
          if (!snakes[i].alive) continue;
          const others = snakes.filter((_, j) => j !== i);
          const { died, ateFoodIdx } = stepSnake(snakes[i], food, others);
          if (died) {
            snakes[i].alive = false;
          } else if (ateFoodIdx >= 0) {
            snakes[i].score++;
            food.splice(ateFoodIdx, 1);
            const newFood = spawnFood(snakes, food);
            if (newFood) food.push(newFood);
          }
        }

        const alive = snakes.filter(s => s.alive);
        if (alive.length <= 1) {
          const winner = alive.length === 1 ? alive[0].id : null;
          if (winner === 0) setMatchScore(s => ({ ...s, p1: s.p1 + 1 }));
          if (winner === 1) setMatchScore(s => ({ ...s, p2: s.p2 + 1 }));
          return { ...prev, snakes, food, gameOver: true, winner, tick: prev.tick + 1 };
        }

        return { ...prev, snakes, food, tick: prev.tick + 1 };
      });
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [state.gameOver]);

  const restart = useCallback(() => {
    p1Dir.current = "RIGHT";
    p1Next.current = "RIGHT";
    p2Dir.current = "LEFT";
    p2Next.current = "LEFT";
    setState(freshState());
  }, []);

  return { state, restart, matchScore };
}
