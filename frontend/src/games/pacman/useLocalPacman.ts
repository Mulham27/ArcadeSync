// games/pacman/useLocalPacman.ts
// 2-player Local Pac-Man. P1 = Pac-Man (WASD or Arrows), P2 = Ghost (Arrows or WASD).

import { useState, useEffect, useCallback, useRef } from "react";
import type { PacManGameState, Direction, Ghost } from "../../types/game";
import {
  MAZE_TEMPLATE, buildDotGrid, buildPowerPellets, findPacmanStart,
  findGhostStart, makeGhosts, isWall, applyDir, randomSafeDir,
} from "./logic";

const TICK_MS = 200; // slower = more playable
const FRIGHT_TICKS = 25;

function freshState(): PacManGameState {
  const dots = buildDotGrid(MAZE_TEMPLATE);
  const pellets = buildPowerPellets(MAZE_TEMPLATE);
  const ghosts = makeGhosts(findGhostStart(MAZE_TEMPLATE));
  // P2 controls the first ghost (Blinky)
  ghosts[0].controllable = true;

  return {
    pacmanPos: findPacmanStart(MAZE_TEMPLATE),
    pacmanDir: "LEFT",
    ghosts,
    dots,
    powerPellets: pellets.map(() => true),
    score: 0,
    lives: 3,
    gameOver: false,
    won: false,
    frightTimer: 0,
  };
}

function countDots(dots: boolean[][]): number {
  return dots.reduce((sum, row) => sum + row.filter(Boolean).length, 0);
}

export function useLocalPacman() {
  const [state, setState] = useState<PacManGameState>(freshState);
  // Buffer latest requested direction — cleared only once applied
  const pacPending = useRef<Direction | null>(null);
  // Ghost dir is persistent (not cleared until a new input comes)
  const ghostDir = useRef<Direction>("UP");

  // Keyboard handling — P1: WASD, P2: Arrow keys
  useEffect(() => {
    const P1: Record<string, Direction> = { w: "UP", s: "DOWN", a: "LEFT", d: "RIGHT" };
    const P2: Record<string, Direction> = { ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT" };

    const handler = (e: KeyboardEvent) => {
      const lowerKey = e.key.toLowerCase();
      if (lowerKey in P1) {
        pacPending.current = P1[lowerKey];
        e.preventDefault();
      } else if (e.key in P2) {
        ghostDir.current = P2[e.key];
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Game loop — dep array does NOT include state.lives to avoid interval restarts on every hit
  useEffect(() => {
    if (state.gameOver || state.won) return;

    const id = setInterval(() => {
      setState(prev => {
        if (prev.gameOver || prev.won) return prev;

        // Deep clone
        const dots = prev.dots.map(r => [...r]);
        const powerPellets = [...prev.powerPellets];
        const ghosts: Ghost[] = prev.ghosts.map(g => ({ ...g, pos: { ...g.pos } }));
        let { pacmanPos, pacmanDir, score, lives, frightTimer } = prev;

        // --- P1 (Pac-Man) Movement with turn buffering ---
        // Try to apply the pending direction; if it hits a wall, keep the buffer for next tick
        if (pacPending.current) {
          const testPos = applyDir(pacmanPos, pacPending.current);
          if (!isWall(MAZE_TEMPLATE, testPos.x, testPos.y)) {
            // The pending direction is valid — commit it and clear buffer
            pacmanDir = pacPending.current;
            pacPending.current = null;
          }
          // If invalid, keep pacPending so player can "pre-queue" a turn
        }

        // Move Pac-Man in current direction
        const nextPacPos = applyDir(pacmanPos, pacmanDir);
        if (!isWall(MAZE_TEMPLATE, nextPacPos.x, nextPacPos.y)) {
          pacmanPos = nextPacPos;
        }

        // Eat dots
        if (dots[pacmanPos.y]?.[pacmanPos.x]) {
          dots[pacmanPos.y][pacmanPos.x] = false;
          score += 10;
        }

        // Eat power pellets
        const pelletPositions = buildPowerPellets(MAZE_TEMPLATE);
        pelletPositions.forEach((pp, i) => {
          if (powerPellets[i] && pacmanPos.x === pp.x && pacmanPos.y === pp.y) {
            powerPellets[i] = false;
            score += 50;
            frightTimer = FRIGHT_TICKS;
            ghosts.forEach(g => { if (g.alive) g.frightened = true; });
          }
        });

        // Decrement fright timer
        if (frightTimer > 0) {
          frightTimer--;
          if (frightTimer === 0) ghosts.forEach(g => { g.frightened = false; });
        }

        // --- Ghost Movement ---
        const ghostStart = findGhostStart(MAZE_TEMPLATE);
        for (let i = 0; i < ghosts.length; i++) {
          const g = ghosts[i];
          if (!g.alive) {
            if (frightTimer === 0) {
              g.pos = { ...ghostStart };
              g.alive = true;
            }
            continue;
          }

          if (g.controllable) {
            // P2 controls this ghost — move in the persistent ghostDir every tick
            const next = applyDir(g.pos, ghostDir.current);
            if (!isWall(MAZE_TEMPLATE, next.x, next.y)) {
              g.pos = next;
            }
            // If wall, find another safe direction automatically so ghost doesn't freeze
            else {
              const safe = randomSafeDir(MAZE_TEMPLATE, g.pos);
              const safeNext = applyDir(g.pos, safe);
              if (!isWall(MAZE_TEMPLATE, safeNext.x, safeNext.y)) g.pos = safeNext;
            }
          } else {
            // AI Controlled Ghosts
            if (g.frightened) {
              const d = randomSafeDir(MAZE_TEMPLATE, g.pos);
              const next = applyDir(g.pos, d);
              if (!isWall(MAZE_TEMPLATE, next.x, next.y)) g.pos = next;
            } else {
              const d = randomSafeDir(MAZE_TEMPLATE, g.pos);
              const next = applyDir(g.pos, d);
              if (!isWall(MAZE_TEMPLATE, next.x, next.y)) g.pos = next;
            }
          }
        }

        // Collision: ghost catches pac-man
        for (const g of ghosts) {
          if (!g.alive) continue;
          if (g.pos.x === pacmanPos.x && g.pos.y === pacmanPos.y) {
            if (g.frightened) {
              g.alive = false;
              g.frightened = false;
              score += 200;
            } else {
              lives--;
              if (lives <= 0) {
                return { ...prev, dots, powerPellets, ghosts, pacmanPos, pacmanDir, score, lives: 0, gameOver: true, won: false, frightTimer };
              }
              // Reset positions
              pacmanPos = findPacmanStart(MAZE_TEMPLATE);
              pacmanDir = "LEFT";
              const startG = findGhostStart(MAZE_TEMPLATE);
              ghosts.forEach((ghost, idx) => {
                ghost.pos = { x: startG.x + (idx % 2), y: startG.y + Math.floor(idx / 2) };
                ghost.frightened = false;
                ghost.alive = true;
              });
              pacPending.current = null;
              frightTimer = 0;
            }
          }
        }

        // Win check
        if (countDots(dots) === 0 && powerPellets.every(p => !p)) {
          return { ...prev, dots, powerPellets, ghosts, pacmanPos, pacmanDir, score, lives, gameOver: false, won: true, frightTimer };
        }

        return { ...prev, dots, powerPellets, ghosts, pacmanPos, pacmanDir, score, lives, frightTimer };
      });
    }, TICK_MS);

    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.gameOver, state.won]);

  const restart = useCallback(() => {
    setState(freshState());
    pacPending.current = null;
    ghostDir.current = "UP";
  }, []);

  return { state, restart, maze: MAZE_TEMPLATE };
}
