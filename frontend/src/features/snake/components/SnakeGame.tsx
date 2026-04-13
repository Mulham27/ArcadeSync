import { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, LogOut, Trophy, Gamepad2, Info } from "@/lib/icons";
import type { AIDifficulty, GameMode } from "@/types/game";
import type { SnakeGameState } from "../types";
import { useLocalSnake } from "../hooks/useLocalSnake";
import { useAISnake } from "../hooks/useAISnake";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CELL = 22; // px per cell

function drawGame(ctx: CanvasRenderingContext2D, state: SnakeGameState) {
  const { snakes, food, gridWidth, gridHeight } = state;
  const W = gridWidth * CELL;
  const H = gridHeight * CELL;

  ctx.clearRect(0, 0, W, H);

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#0b1224");
  bgGrad.addColorStop(1, "#020617");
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
    ctx.shadowColor = "#f97316";
    ctx.shadowBlur = 20;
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
        ctx.shadowColor = snake.color;
        ctx.shadowBlur = 15;
        const hg = ctx.createLinearGradient(seg.x * CELL, seg.y * CELL, seg.x * CELL + CELL, seg.y * CELL + CELL);
        hg.addColorStop(0, lightenColor(snake.color, 50));
        hg.addColorStop(1, snake.color);
        ctx.fillStyle = hg;
      } else {
        ctx.fillStyle = adjustAlpha(snake.color, 0.85 - (i / snake.segments.length) * 0.4);
      }

      const pad = isHead ? 1 : 2;
      const radius = isHead ? 6 : 4;
      ctx.beginPath();
      ctx.roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, radius);
      ctx.fill();

      // Head eyes
      if (isHead && snake.alive) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 + 5, seg.y * CELL + CELL / 2 - 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 - 5, seg.y * CELL + CELL / 2 - 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#020617";
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 + 5.5, seg.y * CELL + CELL / 2 - 3.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(seg.x * CELL + CELL / 2 - 4.5, seg.y * CELL + CELL / 2 - 3.5, 1.5, 0, Math.PI * 2);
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

interface SnakeGameProps {
  mode: GameMode;
  difficulty?: AIDifficulty;
  onLeave: () => void;
}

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
      ? "Draw"
      : winner === 0
      ? `${p1Label} Victory`
      : `${p2Label} Victory`
    : null;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center gap-6 w-full"
    >
      {/* Header HUD */}
      <div className="flex justify-between items-end w-full px-2">
        <PlayerBadge label={p1Label} keys={p1Keys} score={snakes[0]?.score ?? 0} color="#6366f1" alive={snakes[0]?.alive ?? true} />
        
        {matchScore && (
          <div className="flex flex-col items-center gap-1 mb-2">
            <span className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em]">Match Series</span>
            <div className="flex items-center gap-4 bg-white/5 px-4 py-2 rounded-2xl border border-white/5 backdrop-blur-sm">
              <span className="text-xl font-black text-indigo-400">{matchScore.p1}</span>
              <div className="h-4 w-px bg-white/10" />
              <span className="text-xl font-black text-emerald-400">{matchScore.p2}</span>
            </div>
          </div>
        )}

        <PlayerBadge label={p2Label} keys={p2Keys} score={snakes[1]?.score ?? 0} color={snakes[1]?.color ?? "#f43f5e"} alive={snakes[1]?.alive ?? true} align="right" />
      </div>

      {/* Canvas Container */}
      <div className="relative rounded-[2.5rem] overflow-hidden border border-white/10 shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] p-4 bg-slate-900/20 backdrop-blur-sm">
        <canvas
          ref={canvasRef}
          width={state.gridWidth * CELL}
          height={state.gridHeight * CELL}
          className="rounded-2xl"
        />

        <AnimatePresence>
          {gameOver && (
            <motion.div 
              initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
              animate={{ opacity: 1, backdropFilter: "blur(8px)" }}
              exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
              className="absolute inset-0 flex items-center justify-center bg-slate-950/60 p-6"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ delay: 0.1, type: "spring", damping: 20 }}
              >
                <Card className="w-full max-w-[280px] border-white/10 bg-slate-900 shadow-2xl">
                  <CardContent className="p-8 flex flex-col items-center gap-6">
                    <div className="relative px-2">
                      <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
                      <Trophy className="relative w-12 h-12 text-primary mx-auto mb-2" />
                    </div>
                    <div className="text-center space-y-1">
                      <h2 className="text-2xl font-black tracking-tight text-white uppercase italic">Game Over</h2>
                      <p className="text-primary font-black uppercase tracking-widest text-[10px]">
                        {winMsg}
                      </p>
                    </div>
                    
                    <div className="flex flex-col gap-3 w-full">
                      <Button onClick={restart} className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold group">
                        <RefreshCw className="mr-2 h-4 w-4 group-hover:rotate-180 transition-transform" />
                        Rematch
                      </Button>
                      <Button variant="ghost" onClick={onLeave} className="w-full h-12 rounded-xl text-muted-foreground hover:text-white font-bold">
                        <LogOut className="mr-2 h-4 w-4" />
                        Quit
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls HUD */}
      {!gameOver && (
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/5 text-[10px] font-black uppercase tracking-widest text-muted-foreground animate-pulse">
            <Gamepad2 className="w-3 h-3" />
            Active Session
          </div>
          
          <div className="flex gap-4 p-1 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-sm">
             <div className="px-4 py-2 rounded-xl bg-white/5 flex items-center gap-2">
                <Info className="w-3 h-3 text-indigo-400" />
                <span className="text-[10px] font-bold text-slate-400">{p1Label}: {p1Keys}</span>
             </div>
             <div className="px-4 py-2 rounded-xl bg-white/5 flex items-center gap-2">
                <Info className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-bold text-slate-400">{p2Label}: {p2Keys}</span>
             </div>
          </div>

          <Button variant="ghost" onClick={onLeave} className="text-muted-foreground hover:text-white opacity-40 hover:opacity-100 transition-opacity">
            <LogOut className="mr-2 h-4 w-4" />
            Quit Mission
          </Button>
        </div>
      )}
    </motion.div>
  );
}

function PlayerBadge({ label, keys, score, color, alive, align = "left" }: { 
  label: string; keys: string; score: number; color: string; alive: boolean; align?: "left" | "right" 
}) {
  return (
    <div className={cn(
      "flex flex-col gap-1 transition-all duration-500",
      !alive && "opacity-20 grayscale scale-95",
      align === "right" ? "items-end text-right" : "items-start text-left"
    )}>
      <Badge variant="outline" className="border-white/5 font-black tracking-widest uppercase text-[10px] text-muted-foreground py-0.5 px-2">
        {label}
      </Badge>
      <div className="space-y-0.5">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-3xl font-black italic tracking-tighter" style={{ color }}>{score}</span>
          <span className="text-[10px] font-black uppercase text-slate-600">Pts</span>
        </div>
        <div className="text-[9px] font-black uppercase tracking-widest text-slate-500 opacity-60">
          CMD: {keys}
        </div>
      </div>
    </div>
  );
}

export default function SnakeGame({ mode, difficulty = "medium", onLeave }: SnakeGameProps) {
  if (mode === "local") return <LocalSnakeView onLeave={onLeave} />;
  if (mode === "ai")    return <AISnakeView difficulty={difficulty} onLeave={onLeave} />;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center gap-8 py-12 text-center"
    >
      <div className="relative">
        <div className="absolute inset-0 bg-primary/20 blur-3xl animate-pulse" />
        <Globe className="relative w-20 h-20 text-primary animate-spin-slow" />
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-black tracking-tight text-white uppercase italic">Establishing Link</h2>
        <p className="text-muted-foreground text-sm font-medium">Synchronizing with the global arcade network…</p>
      </div>
      <Button variant="secondary" onClick={onLeave} className="rounded-2xl px-8 font-black uppercase tracking-widest">
        <LogOut className="mr-2 h-4 w-4" />
        Abort Connection
      </Button>
    </motion.div>
  );
}

import { Globe } from "@/lib/icons";
