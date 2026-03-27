// games/pacman/useAIPacman.ts
// Pac-Man vs AI ghosts (3 difficulty levels)

import { useState, useEffect, useCallback, useRef } from "react";
import type { AIDifficulty, Direction, PacManGameState, Ghost } from "../../types/game";
import {
  MAZE_TEMPLATE, buildDotGrid, buildPowerPellets, findPacmanStart,
  findGhostStart, makeGhosts, isWall, applyDir, bfsStep, randomSafeDir,
} from "./logic";

const TICK_MS = 200; // slower = more playable
const FRIGHT_TICKS = 20;

function freshState(): PacManGameState {
  const dots = buildDotGrid(MAZE_TEMPLATE);
  const pellets = buildPowerPellets(MAZE_TEMPLATE);
  return {
    pacmanPos: findPacmanStart(MAZE_TEMPLATE),
    pacmanDir: "LEFT",
    ghosts: makeGhosts(findGhostStart(MAZE_TEMPLATE)),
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

function ghostAI(ghost: Ghost, pacPos: { x: number; y: number }, maze: string[], difficulty: AIDifficulty): Direction {
  if (difficulty === "easy") return randomSafeDir(maze, ghost.pos);
  if (difficulty === "medium") {
    // chase 50% of time
    if (Math.random() < 0.5) {
      const d = bfsStep(maze, ghost.pos, pacPos);
      if (d) return d;
    }
    return randomSafeDir(maze, ghost.pos);
  }
  // hard: BFS direct chase
  const d = bfsStep(maze, ghost.pos, pacPos);
  return d ?? randomSafeDir(maze, ghost.pos);
}

export function useAIPacman(difficulty: AIDifficulty) {
  const [state, setState] = useState<PacManGameState>(freshState);
  const pendingDir = useRef<Direction | null>(null);

  // Keyboard for Pac-Man — supports both WASD and Arrow keys
  useEffect(() => {
    const map: Record<string, Direction> = {
      ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT",
      w: "UP", s: "DOWN", a: "LEFT", d: "RIGHT",
    };
    const handler = (e: KeyboardEvent) => {
      // Use lowercase for letter keys, raw string for named keys (Arrow keys)
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const d = map[key];
      if (d) { pendingDir.current = d; e.preventDefault(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Game loop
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

        // Turn Buffering: try to apply pending direction;
        // if it hits a wall, keep the buffer so player can pre-queue a turn
        if (pendingDir.current) {
          const testPos = applyDir(pacmanPos, pendingDir.current);
          if (!isWall(MAZE_TEMPLATE, testPos.x, testPos.y)) {
            pacmanDir = pendingDir.current;
            pendingDir.current = null; // clear buffer only once applied
          }
          // else keep buffer to enable turn-buffering around corners
        }

        // Move Pac-Man in current direction
        const nextPos = applyDir(pacmanPos, pacmanDir);
        if (!isWall(MAZE_TEMPLATE, nextPos.x, nextPos.y)) {
          pacmanPos = nextPos;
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

        // Move ghosts (AI)
        const ghostStart = findGhostStart(MAZE_TEMPLATE);
        for (const ghost of ghosts) {
          if (!ghost.alive) {
            // Respawn logic: ghosts return to start after being eaten
            // For simplicity, they just reappear after a while or move back
            // Here we just snap them back and set them alive if fright is over
            if (frightTimer === 0) {
              ghost.pos = { ...ghostStart };
              ghost.alive = true;
            }
            continue;
          }

          if (ghost.frightened) {
            const d = randomSafeDir(MAZE_TEMPLATE, ghost.pos);
            const next = applyDir(ghost.pos, d);
            if (!isWall(MAZE_TEMPLATE, next.x, next.y)) ghost.pos = next;
          } else {
            const d = ghostAI(ghost, pacmanPos, MAZE_TEMPLATE, difficulty);
            const next = applyDir(ghost.pos, d);
            if (!isWall(MAZE_TEMPLATE, next.x, next.y)) ghost.pos = next;
          }
        }

        // Collision: ghost catches pac-man
        for (const ghost of ghosts) {
          if (!ghost.alive) continue;
          if (ghost.pos.x === pacmanPos.x && ghost.pos.y === pacmanPos.y) {
            if (ghost.frightened) {
              ghost.alive = false;
              ghost.frightened = false;
              score += 200;
            } else {
              lives--;
              if (lives <= 0) return { ...prev, dots, powerPellets, ghosts, pacmanPos, pacmanDir, score, lives: 0, gameOver: true, won: false, frightTimer };
              // Reset positions
              pacmanPos = findPacmanStart(MAZE_TEMPLATE);
              pacmanDir = "LEFT";
              const startG = findGhostStart(MAZE_TEMPLATE);
              ghosts.forEach((g, idx) => {
                g.pos = { x: startG.x + (idx % 2), y: startG.y + Math.floor(idx / 2) };
                g.frightened = false;
                g.alive = true;
              });
              pendingDir.current = null;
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
  }, [state.gameOver, state.won, difficulty]);

  const restart = useCallback(() => { setState(freshState()); pendingDir.current = null; }, []);
  return { state, restart, maze: MAZE_TEMPLATE };
}
