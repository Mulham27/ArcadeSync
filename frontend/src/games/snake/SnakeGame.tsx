// games/snake/SnakeGame.tsx
// Canvas-based Snake renderer. Supports local, AI, and online modes.

import { useRef, useEffect } from "react";
import type { SnakeGameState, AIDifficulty, GameMode } from "../../types/game";
import { useLocalSnake } from "./useLocalSnake";
import { useAISnake } from "./useAISnake";

const CELL = 22; // px per cell

function drawGame(ctx: CanvasRenderingContext2D, state: SnakeGameState) {
  const { snakes, food, gridWidth, gridHeight } = state;
  const W = gridWidth * CELL;
  const H = gridHeight * CELL;

  ctx.clearRect(0, 0, W, H);

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#0b1120");
  bgGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle grid lines
  ctx.strokeStyle = "rgba(255,255,255,0.03)";
  ctx.lineWidth = 0.5;
  for (let x = 0; x <= gridWidth; x++) {
    ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); ctx.stroke();
  }
  for (let y = 0; y <= gridHeight; y++) {
    ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(W, y * CELL); ctx.stroke();
  }

  // Food — glowing apple
  for (const f of food) {
    const fx = f.x * CELL + CELL / 2;
    const fy = f.y * CELL + CELL / 2;
    ctx.save();
    // Outer glow
    ctx.shadowColor = "#fb923c";
    ctx.shadowBlur = 18;
    // Gradient fill
    const grad = ctx.createRadialGradient(fx - 2, fy - 2, 1, fx, fy, CELL / 2 - 1);
    grad.addColorStop(0, "#fde68a");
    grad.addColorStop(1, "#f97316");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(fx, fy, CELL / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Snakes
  for (const snake of snakes) {
    if (!snake.segments.length) continue;
    const alpha = snake.alive ? 1 : 0.3;

    for (let i = 0; i < snake.segments.length; i++) {
      const seg = snake.segments[i];
      const isHead = i === 0;
      ctx.save();
      ctx.globalAlpha = alpha;

      if (isHead) {
        // Head: brighter gradient
        ctx.shadowColor = snake.color;
        ctx.shadowBlur = 12;
        const hg = ctx.createLinearGradient(seg.x * CELL, seg.y * CELL, seg.x * CELL + CELL, seg.y * CELL + CELL);
        hg.addColorStop(0, lightenColor(snake.color, 40));
        hg.addColorStop(1, snake.color);
        ctx.fillStyle = hg;
      } else {
        // Body: slightly dimmer
        ctx.fillStyle = adjustAlpha(snake.color, 0.75 - (i / snake.segments.length) * 0.25);
      }

      const pad = isHead ? 1 : 2;
      const radius = isHead ? 5 : 3;
      ctx.beginPath();
      ctx.roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, radius);
      ctx.fill();

      // Head eyes
      if (isHead && snake.alive) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 + 4, seg.y * CELL + CELL / 2 - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 - 4, seg.y * CELL + CELL / 2 - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Pupils
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 + 4.5, seg.y * CELL + CELL / 2 - 3.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 - 3.5, seg.y * CELL + CELL / 2 - 3.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function adjustAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function lightenColor(hex: string, amount: number): string {
  const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + amount);
  const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + amount);
  const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + amount);
  return `rgb(${r},${g},${b})`;
}

// ── Props ────────────────────────────────────────────────────────────────────

interface SnakeGameProps {
  mode: GameMode;
  difficulty?: AIDifficulty;
  onLeave: () => void;
}

// ── Local Sub-component ───────────────────────────────────────────────────────

function LocalSnakeView({ onLeave }: { onLeave: () => void }) {
  const { state, restart, matchScore } = useLocalSnake();
  return <SnakeCanvas state={state} restart={restart} onLeave={onLeave}
    p1Label="Player 1" p1Keys="WASD" p2Label="Player 2" p2Keys="Arrows" matchScore={matchScore} />;
}

function AISnakeView({ difficulty, onLeave }: { difficulty: AIDifficulty; onLeave: () => void }) {
  const { state, restart } = useAISnake(difficulty);
  return <SnakeCanvas state={state} restart={restart} onLeave={onLeave}
    p1Label="You" p1Keys="WASD / ↑↓←→" p2Label={`AI`} p2Keys={difficulty} />;
}

// ── Canvas View ───────────────────────────────────────────────────────────────

function SnakeCanvas({
  state, restart, onLeave, p1Label, p1Keys, p2Label, p2Keys, matchScore
}: {
  state: SnakeGameState;
  restart: () => void;
  onLeave: () => void;
  p1Label: string;
  p1Keys: string;
  p2Label: string;
  p2Keys: string;
  matchScore?: { p1: number; p2: number };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawGame(ctx, state);
  }, [state]);

  const { snakes, gameOver, winner } = state;

  const winMsg = gameOver
    ? winner === null
      ? "🤝 Draw!"
      : winner === 0
      ? `🏆 ${p1Label} Wins!`
      : `🏆 ${p2Label} Wins!`
    : null;

  return (
    <div className="flex flex-col items-center gap-4 animate-fade-in w-full">
      {/* Header scores */}
      <div className="flex justify-between items-center w-full px-2">
        <PlayerBadge label={p1Label} keys={p1Keys} score={snakes[0]?.score ?? 0} color="#6366f1" alive={snakes[0]?.alive ?? true} />
        {matchScore && (
          <div className="flex flex-col items-center justify-center -translate-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none mb-1">Match Score</span>
            <div className="flex items-center gap-3 font-black text-2xl drop-shadow-lg leading-none">
              <span className="text-indigo-400">{matchScore.p1}</span>
              <span className="text-slate-600 text-sm opacity-50 font-bold">VS</span>
              <span className="text-emerald-400">{matchScore.p2}</span>
            </div>
          </div>
        )}
        <PlayerBadge label={p2Label} keys={p2Keys} score={snakes[1]?.score ?? 0} color={snakes[1]?.color ?? "#f43f5e"} alive={snakes[1]?.alive ?? true} />
      </div>

      {/* Canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-700/60 shadow-2xl shadow-black/60">
        <canvas
          ref={canvasRef}
          width={state.gridWidth * CELL}
          height={state.gridHeight * CELL}
          className="block"
        />
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-md gap-5">
            <p className="text-4xl font-extrabold text-white drop-shadow-lg">{winMsg}</p>
            <div className="flex gap-3">
              <button onClick={restart}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all active:scale-95 shadow-lg shadow-indigo-900/40">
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

      {/* Controls hint */}
      {!gameOver && (
        <div className="flex gap-4 text-xs text-slate-500 bg-slate-800/40 px-4 py-2 rounded-full border border-slate-700/40">
          <span>🎮 <span className="text-slate-300">{p1Label}:</span> {p1Keys}</span>
          <span className="text-slate-700">|</span>
          <span>🎮 <span className="text-slate-300">{p2Label}:</span> {p2Keys}</span>
        </div>
      )}

      {!gameOver && (
        <button onClick={onLeave}
          className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-all active:scale-95">
          🚪 Leave
        </button>
      )}
    </div>
  );
}

function PlayerBadge({ label, keys, score, color, alive }: { label: string; keys: string; score: number; color: string; alive: boolean }) {
  return (
    <div className={`flex flex-col items-center px-4 py-2 rounded-xl bg-slate-800/60 border border-slate-700/50 min-w-[110px] transition-opacity ${!alive ? "opacity-30" : ""}`}>
      <span className="text-xs text-slate-300 font-bold">{label}</span>
      <span className="text-[10px] text-slate-500 mb-0.5">{keys}</span>
      <span className="text-3xl font-black leading-none mt-1" style={{ color }}>{score}</span>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export default function SnakeGame({ mode, difficulty = "medium", onLeave }: SnakeGameProps) {
  if (mode === "local") return <LocalSnakeView onLeave={onLeave} />;
  if (mode === "ai")    return <AISnakeView difficulty={difficulty} onLeave={onLeave} />;

  // Online placeholder
  return (
    <div className="flex flex-col items-center gap-4 text-center animate-fade-in">
      <p className="text-slate-300">🌐 Online Snake — share room and wait for opponent…</p>
      <p className="text-slate-500 text-sm">(Connect to room and game starts automatically)</p>
      <button onClick={onLeave} className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold transition-all active:scale-95">
        🚪 Leave
      </button>
    </div>
  );
}
