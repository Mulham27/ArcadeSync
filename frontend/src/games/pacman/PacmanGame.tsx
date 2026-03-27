// games/pacman/PacmanGame.tsx
// Canvas-based Pac-Man renderer — professional look with glow effects.

import { useRef, useEffect, useState } from "react";
import type { PacManGameState, AIDifficulty, GameMode } from "../../types/game";
import { useAIPacman } from "./useAIPacman";
import { useLocalPacman } from "./useLocalPacman";
import { CELL_SIZE, MAZE_TEMPLATE } from "./logic";

const CELL = CELL_SIZE;

function drawGame(ctx: CanvasRenderingContext2D, state: PacManGameState, tick: number) {
  const { pacmanPos, pacmanDir, ghosts, dots, powerPellets } = state;
  const H = dots.length;
  const W = dots[0].length;

  ctx.clearRect(0, 0, W * CELL, H * CELL);

  // Background
  ctx.fillStyle = "#05091a";
  ctx.fillRect(0, 0, W * CELL, H * CELL);

  // Maze walls
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (MAZE_TEMPLATE[y][x] === "#") {
        ctx.save();
        const wGrad = ctx.createLinearGradient(x * CELL, y * CELL, x * CELL + CELL, y * CELL + CELL);
        wGrad.addColorStop(0, "#1e3a8a");
        wGrad.addColorStop(1, "#1e40af");
        ctx.fillStyle = wGrad;
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        ctx.strokeStyle = "rgba(96,165,250,0.35)";
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1);
        ctx.restore();
      }
    }
  }

  // Dots
  dots.forEach((row, y) => {
    row.forEach((dot, x) => {
      if (!dot) return;
      if (MAZE_TEMPLATE[y]?.[x] === "#") return;
      ctx.save();
      ctx.fillStyle = "#fde68a";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  });

  // Power pellets (animated pulse)
  const powerPos = [
    { x: 1, y: 2 }, { x: 17, y: 2 }, { x: 1, y: 15 }, { x: 17, y: 15 },
  ];
  const pulse = Math.sin(tick * 0.2) * 1.5 + 3.5;
  powerPos.forEach(({ x, y }, i) => {
    if (!powerPellets[i]) return;
    ctx.save();
    ctx.fillStyle = "#fbbf24";
    ctx.shadowColor = "#f59e0b";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Pac-Man — animated chomping mouth
  const mouthAngle = (Math.sin(tick * 0.4) * 0.15 + 0.15) * Math.PI;
  const px = pacmanPos.x * CELL + CELL / 2;
  const py = pacmanPos.y * CELL + CELL / 2;
  const rad = CELL / 2 - 1;

  let baseAngle = 0;
  if (pacmanDir === "RIGHT") baseAngle = 0;
  else if (pacmanDir === "LEFT")  baseAngle = Math.PI;
  else if (pacmanDir === "UP")    baseAngle = -Math.PI / 2;
  else if (pacmanDir === "DOWN")  baseAngle = Math.PI / 2;

  ctx.save();
  ctx.shadowColor = "#facc15";
  ctx.shadowBlur = 18;
  const pacGrad = ctx.createRadialGradient(px - 3, py - 3, 1, px, py, rad);
  pacGrad.addColorStop(0, "#fef08a");
  pacGrad.addColorStop(1, "#eab308");
  ctx.fillStyle = pacGrad;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, rad, baseAngle + mouthAngle, baseAngle + Math.PI * 2 - mouthAngle);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Eye
  ctx.save();
  ctx.fillStyle = "#1e293b";
  const eyeOffsetX = Math.cos(baseAngle - Math.PI / 2) * (rad * 0.45);
  const eyeOffsetY = Math.sin(baseAngle - Math.PI / 2) * (rad * 0.45);
  ctx.beginPath();
  ctx.arc(px + eyeOffsetX, py + eyeOffsetY, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Ghosts
  ghosts.forEach(g => {
    if (!g.alive) return;
    const gx = g.pos.x * CELL;
    const gy = g.pos.y * CELL;
    const sz = CELL - 2;
    const midX = gx + 1 + sz / 2;
    const topY  = gy + 1;

    ctx.save();
    if (g.frightened) {
      ctx.fillStyle = "#2563eb";
      ctx.shadowColor = "#3b82f6";
    } else {
      ctx.fillStyle = g.color;
      ctx.shadowColor = g.color;
    }
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.arc(midX, topY + sz / 2, sz / 2, Math.PI, 0);
    const waveCount = 3;
    const waveW = sz / waveCount;
    for (let w = 0; w < waveCount; w++) {
      const wx = gx + 1 + sz - w * waveW;
      const midW = wx - waveW / 2;
      ctx.quadraticCurveTo(midW, topY + sz + 4, wx - waveW, topY + sz);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (!g.frightened) {
      ctx.save();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.ellipse(midX - sz * 0.22, topY + sz * 0.38, sz * 0.14, sz * 0.18, 0, 0, Math.PI * 2);
      ctx.ellipse(midX + sz * 0.22, topY + sz * 0.38, sz * 0.14, sz * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1d4ed8";
      ctx.beginPath();
      ctx.arc(midX - sz * 0.22, topY + sz * 0.42, sz * 0.08, 0, Math.PI * 2);
      ctx.arc(midX + sz * 0.22, topY + sz * 0.42, sz * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = "#93c5fd";
      ctx.beginPath();
      ctx.arc(midX - sz * 0.2, topY + sz * 0.4, sz * 0.07, 0, Math.PI * 2);
      ctx.arc(midX + sz * 0.2, topY + sz * 0.4, sz * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
}

// ── Shared canvas view ──────────────────────────────────────────────────────

function PacmanCanvas({
  state, restart, onLeave, mode,
}: {
  state: PacManGameState;
  restart: () => void;
  onLeave: () => void;
  mode: GameMode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (state.gameOver || state.won) return;
    const id = setInterval(() => setTick(t => t + 1), 80);
    return () => clearInterval(id);
  }, [state.gameOver, state.won]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawGame(ctx, state, tick);
  }, [state, tick]);

  const winMsg = state.gameOver ? "💀 Game Over!" : state.won ? "🏆 You Won!" : null;

  return (
    <div className="flex flex-col items-center gap-4 animate-fade-in w-full">
      <div className="flex justify-between w-full max-w-[500px] px-2 gap-3">
        <ScoreBadge label="Score" value={state.score} color="#facc15" />
        <ScoreBadge label="Lives" value={"❤️".repeat(Math.max(0, state.lives))} color="#ef4444" />
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-blue-900/60 shadow-2xl shadow-blue-950/60">
        <canvas
          ref={canvasRef}
          width={state.dots[0].length * CELL_SIZE}
          height={state.dots.length * CELL_SIZE}
          className="block"
        />
        {(state.gameOver || state.won) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-md gap-5">
            <p className="text-4xl font-extrabold text-white drop-shadow-lg">{winMsg}</p>
            <p className="text-slate-400 text-lg font-semibold">Score: {state.score}</p>
            <div className="flex gap-3">
              <button onClick={restart}
                className="px-6 py-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold transition-all active:scale-95 shadow-lg shadow-yellow-900/40">
                🔄 Play Again
              </button>
              <button onClick={onLeave}
                className="px-6 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold transition-all active:scale-95">
                🚪 Leave
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-6 text-xs text-slate-500 font-medium bg-slate-800/40 px-4 py-2 rounded-full border border-slate-700/50">
          <span>⌨️ <span className="text-slate-300">Pac-Man:</span> WASD or ↑↓←→</span>
          {mode === "local" && <span>⌨️ <span className="text-slate-300">Ghost (P2):</span> Arrow keys</span>}
        </div>
        <button onClick={onLeave}
          className="mt-1 text-slate-500 hover:text-slate-200 text-sm font-semibold transition-colors">
          Back to Lobby
        </button>
      </div>
    </div>
  );
}

// ── Sub-components so only ONE hook is active at a time ──────────────────────

function LocalPacmanView({ onLeave }: { onLeave: () => void }) {
  const { state, restart } = useLocalPacman();
  return <PacmanCanvas state={state} restart={restart} onLeave={onLeave} mode="local" />;
}

function AIPacmanView({ difficulty, onLeave }: { difficulty: AIDifficulty; onLeave: () => void }) {
  const { state, restart } = useAIPacman(difficulty);
  return <PacmanCanvas state={state} restart={restart} onLeave={onLeave} mode="ai" />;
}

// ── Main export ───────────────────────────────────────────────────────────────

interface PacmanGameProps {
  mode: GameMode;
  difficulty?: AIDifficulty;
  onLeave: () => void;
}

export default function PacmanGame({ mode, difficulty = "medium", onLeave }: PacmanGameProps) {
  if (mode === "local") return <LocalPacmanView onLeave={onLeave} />;
  if (mode === "ai")    return <AIPacmanView difficulty={difficulty} onLeave={onLeave} />;

  return (
    <div className="flex flex-col items-center gap-4 text-center animate-fade-in">
      <p className="text-slate-300">🌐 Online Pac-Man — coming soon!</p>
      <button onClick={onLeave} className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold transition-all active:scale-95">
        🚪 Leave
      </button>
    </div>
  );
}

function ScoreBadge({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div className="flex flex-col items-center px-4 py-2 rounded-xl bg-slate-800/60 border border-slate-700/50 min-w-[100px] flex-1">
      <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{label}</span>
      <span className="text-xl font-black mt-0.5 leading-snug" style={{ color }}>{value}</span>
    </div>
  );
}
