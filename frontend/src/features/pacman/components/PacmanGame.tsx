import { useRef, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, LogOut, Trophy, Gamepad2, Info, Skull, Globe } from "@/lib/icons";
import type { AIDifficulty, GameMode } from "@/types/game";
import type { PacManGameState } from "../types";
import { useAIPacman } from "../hooks/useAIPacman";
import { useLocalPacman } from "../hooks/useLocalPacman";
import { CELL_SIZE, MAZE_TEMPLATE } from "../utils/logic";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CELL = CELL_SIZE;

function drawGame(ctx: CanvasRenderingContext2D, state: PacManGameState, tick: number) {
  const { pacmanPos, pacmanDir, ghosts, dots, powerPellets } = state;
  const H = dots.length;
  const W = dots[0].length;

  ctx.clearRect(0, 0, W * CELL, H * CELL);

  // Background
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, W * CELL, H * CELL);

  // Maze walls with neon glow
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (MAZE_TEMPLATE[y][x] === "#") {
        ctx.save();
        const wGrad = ctx.createLinearGradient(x * CELL, y * CELL, x * CELL + CELL, y * CELL + CELL);
        wGrad.addColorStop(0, "#1e3a8a");
        wGrad.addColorStop(1, "#1e40af");
        ctx.fillStyle = wGrad;
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        ctx.strokeStyle = "rgba(96,165,250,0.4)";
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
      ctx.fillStyle = "#fef08a";
      ctx.shadowColor = "#facc15";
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
  const pulse = Math.sin(tick * 0.2) * 1.5 + 4;
  powerPos.forEach(({ x, y }, i) => {
    if (!powerPellets[i]) return;
    ctx.save();
    ctx.fillStyle = "#facc15";
    ctx.shadowColor = "#f59e0b";
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Pac-Man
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
  ctx.shadowBlur = 15;
  const pacGrad = ctx.createRadialGradient(px - 3, py - 3, 1, px, py, rad);
  pacGrad.addColorStop(0, "#fef08a");
  pacGrad.addColorStop(1, "#facc15");
  ctx.fillStyle = pacGrad;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, rad, baseAngle + mouthAngle, baseAngle + Math.PI * 2 - mouthAngle);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Eye
  ctx.save();
  ctx.fillStyle = "#020617";
  const eyeOffsetX = Math.cos(baseAngle - Math.PI / 2) * (rad * 0.45);
  const eyeOffsetY = Math.sin(baseAngle - Math.PI / 2) * (rad * 0.45);
  ctx.beginPath();
  ctx.arc(px + eyeOffsetX, py + eyeOffsetY, 1.8, 0, Math.PI * 2);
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
    ctx.shadowBlur = 15;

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
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(midX - sz * 0.22, topY + sz * 0.42, sz * 0.08, 0, Math.PI * 2);
      ctx.arc(midX + sz * 0.22, topY + sz * 0.42, sz * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
}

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

  const winMsg = state.gameOver ? "Mission Failed" : state.won ? "System Overload Success" : null;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center gap-6 w-full"
    >
      <div className="flex justify-between w-full max-w-[500px] px-2 gap-4">
        <ScoreBadge label="Points" value={state.score} color="#facc15" />
        <ScoreBadge label="Integrity" value={"❤️".repeat(Math.max(0, state.lives))} color="#ef4444" align="right" />
      </div>

      <div className="relative rounded-[2.5rem] overflow-hidden border border-white/10 shadow-[0_0_50px_-12px_rgba(30,58,138,0.3)] p-4 bg-slate-900/20 backdrop-blur-sm">
        <canvas
          ref={canvasRef}
          width={state.dots[0].length * CELL_SIZE}
          height={state.dots.length * CELL_SIZE}
          className="rounded-2xl"
        />

        <AnimatePresence>
          {(state.gameOver || state.won) && (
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
                <Card className="w-full max-w-[300px] border-white/10 bg-slate-900 shadow-2xl">
                  <CardContent className="p-8 flex flex-col items-center gap-6">
                    <div className="relative">
                      <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
                      {state.won ? (
                        <Trophy className="relative w-12 h-12 text-primary mx-auto mb-2" />
                      ) : (
                        <Skull className="relative w-12 h-12 text-rose-500 mx-auto mb-2" />
                      )}
                    </div>
                    <div className="text-center space-y-1">
                      <h2 className="text-2xl font-black tracking-tight text-white uppercase italic">
                        {state.won ? "Victory" : "Terminated"}
                      </h2>
                      <p className={cn(
                        "font-black uppercase tracking-widest text-[10px]",
                        state.won ? "text-primary" : "text-rose-500"
                      )}>
                        {winMsg}
                      </p>
                    </div>

                    <div className="bg-white/5 w-full py-4 rounded-2xl border border-white/5 text-center">
                       <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Final Harvest</div>
                       <div className="text-3xl font-black italic tracking-tighter text-white">{state.score}</div>
                    </div>
                    
                    <div className="flex flex-col gap-3 w-full">
                      <Button onClick={restart} className="w-full h-12 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold group">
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

      <div className="w-full flex flex-col items-center gap-4">
        {!state.gameOver && !state.won && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/5 text-[10px] font-black uppercase tracking-widest text-muted-foreground animate-pulse">
            <Gamepad2 className="w-3 h-3" />
            Neural Link Active
          </div>
        )}
        
        <div className="flex gap-4 p-1 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-sm">
           <div className="px-4 py-2 rounded-xl bg-white/5 flex items-center gap-2">
              <Info className="w-3 h-3 text-indigo-400" />
              <span className="text-[10px] font-bold text-slate-400">Pac: WASD / Arrows</span>
           </div>
           {mode === "local" && (
             <div className="px-4 py-2 rounded-xl bg-white/5 flex items-center gap-2">
                <Skull className="w-3 h-3 text-rose-500" />
                <span className="text-[10px] font-bold text-slate-400">Ghost (P2): Arrows</span>
             </div>
           )}
        </div>

        <Button variant="ghost" onClick={onLeave} className="text-muted-foreground hover:text-white opacity-40 hover:opacity-100 transition-opacity">
          <LogOut className="mr-2 h-4 w-4" />
          Quit to Headquarters
        </Button>
      </div>
    </motion.div>
  );
}

function LocalPacmanView({ onLeave }: { onLeave: () => void }) {
  const { state, restart } = useLocalPacman();
  return <PacmanCanvas state={state} restart={restart} onLeave={onLeave} mode="local" />;
}

function AIPacmanView({ difficulty, onLeave }: { difficulty: AIDifficulty; onLeave: () => void }) {
  const { state, restart } = useAIPacman(difficulty);
  return <PacmanCanvas state={state} restart={restart} onLeave={onLeave} mode="ai" />;
}

interface PacmanGameProps {
  mode: GameMode;
  difficulty?: AIDifficulty;
  onLeave: () => void;
}

export default function PacmanGame({ mode, difficulty = "medium", onLeave }: PacmanGameProps) {
  if (mode === "local") return <LocalPacmanView onLeave={onLeave} />;
  if (mode === "ai")    return <AIPacmanView difficulty={difficulty} onLeave={onLeave} />;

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



function ScoreBadge({ label, value, color, align = "left" }: { 
  label: string; value: number | string; color: string; align?: "left" | "right" 
}) {
  return (
    <div className={cn(
      "flex flex-col gap-1 transition-all duration-500",
      align === "right" ? "items-end text-right" : "items-start text-left"
    )}>
      <Badge variant="outline" className="border-white/5 font-black tracking-widest uppercase text-[10px] text-muted-foreground py-0.5 px-2">
        {label}
      </Badge>
      <div className="space-y-0.5">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-3xl font-black italic tracking-tighter" style={{ color }}>{value}</span>
        </div>
      </div>
    </div>
  );
}
