import React, { useEffect, useReducer, useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Skull, RefreshCw, LogOut, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Zap, Clock, Users } from "@/lib/icons";
import type { Socket } from "socket.io-client";
import { createBoard, applyMove, hasWon, hasLost, aiPickDirection } from "../utils/game2048Logic";
import type { Board, Direction } from "../utils/game2048Logic";
import type { GameMode, AIDifficulty } from "@/types/game";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// ─── Tile palette ──────────────────────────────────────────────────────────

const TILE_PALETTE: Record<number, { bg: string; color: string; glow?: string }> = {
  0:    { bg: "bg-slate-800/60",  color: "text-transparent" },
  2:    { bg: "bg-amber-50",      color: "text-stone-700" },
  4:    { bg: "bg-amber-100",     color: "text-stone-700" },
  8:    { bg: "bg-orange-400",    color: "text-white",  glow: "shadow-orange-400/50" },
  16:   { bg: "bg-orange-500",    color: "text-white",  glow: "shadow-orange-500/50" },
  32:   { bg: "bg-red-500",       color: "text-white",  glow: "shadow-red-500/50" },
  64:   { bg: "bg-red-600",       color: "text-white",  glow: "shadow-red-600/60" },
  128:  { bg: "bg-yellow-400",    color: "text-white",  glow: "shadow-yellow-400/60" },
  256:  { bg: "bg-yellow-500",    color: "text-white",  glow: "shadow-yellow-500/60" },
  512:  { bg: "bg-amber-500",     color: "text-white",  glow: "shadow-amber-500/60" },
  1024: { bg: "bg-primary",       color: "text-white",  glow: "shadow-primary/70" },
  2048: { bg: "bg-emerald-400",   color: "text-white",  glow: "shadow-emerald-400/80" },
};

function tileFontSize(val: number): string {
  if (val >= 1024) return "text-lg";
  if (val >= 128)  return "text-xl";
  return "text-2xl";
}

// ─── Types ─────────────────────────────────────────────────────────────────

interface PlayerInfo {
  socketId: string;
  id: string;
  score: number;
  isAI: boolean;
}

interface OnlineState {
  boards: Record<string, Board>;
  players: PlayerInfo[];
  status: "waiting" | "countdown" | "playing" | "finished";
  countdown: number | null;
  winner: string | null;
  endReason: string | null;
  lastMover: string | null;
}

type OnlineAction =
  | { type: "JOINED" }
  | { type: "PLAYER_UPDATE"; players: PlayerInfo[] }
  | { type: "COUNTDOWN"; count: number }
  | { type: "START"; boards: Record<string, Board>; players: PlayerInfo[] }
  | { type: "BOARD_UPDATE"; boards: Record<string, Board>; players: PlayerInfo[]; movedBy: string }
  | { type: "GAME_OVER"; winner: string; reason: string; players: PlayerInfo[]; boards: Record<string, Board> };

const initialOnlineState: OnlineState = {
  boards: {}, players: [], status: "waiting",
  countdown: null, winner: null, endReason: null, lastMover: null,
};

function onlineReducer(state: OnlineState, action: OnlineAction): OnlineState {
  switch (action.type) {
    case "JOINED":        return { ...state };
    case "PLAYER_UPDATE": return { ...state, players: action.players };
    case "COUNTDOWN":     return { ...state, status: "countdown", countdown: action.count };
    case "START":         return { ...state, status: "playing", boards: action.boards, players: action.players, countdown: null };
    case "BOARD_UPDATE":  return { ...state, boards: action.boards, players: action.players, lastMover: action.movedBy };
    case "GAME_OVER":     return { ...state, status: "finished", winner: action.winner, endReason: action.reason, players: action.players, boards: action.boards };
    default:              return state;
  }
}

// ─── Props ─────────────────────────────────────────────────────────────────

interface Game2048Props {
  socket: Socket;
  roomId: string;
  playerId: string;
  mode: GameMode;
  aiDifficulty?: AIDifficulty;
  onLeave: () => void;
}

// ─── Sub-components ────────────────────────────────────────────────────────

function Tile({ val }: { val: number }) {
  const palette = TILE_PALETTE[val] ?? { bg: "bg-slate-700", color: "text-white", glow: "shadow-slate-700/50" };
  return (
    <motion.div
      layout
      initial={val ? { scale: 0.6, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className={cn(
        "flex items-center justify-center rounded-xl font-black select-none",
        "w-full aspect-square shadow-md",
        palette.bg, palette.color,
        val && palette.glow ? `shadow-lg ${palette.glow}` : "",
        tileFontSize(val),
      )}
    >
      {val !== 0 ? val : ""}
    </motion.div>
  );
}

function ScorePanel({ label, score, glow, controls }: {
  label: string; score: number; glow?: boolean; controls: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className={cn(
        "flex flex-col items-center px-4 py-2 rounded-2xl border transition-all duration-300",
        glow
          ? "bg-primary/10 border-primary/40 shadow-[0_0_20px_rgba(124,58,237,0.2)]"
          : "bg-white/5 border-white/5"
      )}>
        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">{label}</span>
        <span className="text-2xl font-black italic tracking-tighter text-white">{score.toLocaleString()}</span>
      </div>
      <span className="text-[9px] font-black uppercase tracking-widest text-center text-slate-700">{controls}</span>
    </div>
  );
}

function BoardGrid({ board }: { board: Board | null | undefined }) {
  const b = board ?? Array.from({ length: 4 }, () => Array(4).fill(0));
  return (
    <div className="grid grid-cols-4 gap-2 p-3 bg-slate-950 rounded-2xl border border-white/5 shadow-2xl w-full max-w-[320px]">
      {b.map((row, r) =>
        row.map((val, c) => <Tile key={`${r}-${c}`} val={val} />)
      )}
    </div>
  );
}

function BoardCard({
  board, label, score, controls, isWinner, isLoser, isActive,
}: {
  board: Board | null | undefined;
  label: string;
  score: number;
  controls: string;
  isWinner: boolean;
  isLoser: boolean;
  isActive: boolean;
}) {
  return (
    <motion.div
      animate={{ scale: isActive ? 1.02 : 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="flex flex-col items-center gap-3"
    >
      <ScorePanel label={label} score={score} glow={isActive} controls={controls} />
      <div className="relative w-full max-w-[320px]">
        <BoardGrid board={board} />
        <AnimatePresence>
          {isWinner && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/80 backdrop-blur-md gap-3"
            >
              <Trophy className="w-10 h-10 text-primary" />
              <span className="text-xl font-black italic uppercase text-white tracking-tighter">Winner!</span>
            </motion.div>
          )}
          {isLoser && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/80 backdrop-blur-md gap-3"
            >
              <Skull className="w-10 h-10 text-rose-500" />
              <span className="text-xl font-black italic uppercase text-rose-400 tracking-tighter">Stuck</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ─── DPad button (module-level to avoid component-in-render error) ────────────

interface DPadBtnProps {
  dir: Direction;
  icon: React.ReactNode;
  onDir: (d: Direction) => void;
  disabled: boolean;
}

function DPadBtn({ dir, icon, onDir, disabled }: DPadBtnProps) {
  return (
    <Button
      size="icon"
      variant="secondary"
      disabled={disabled}
      onPointerDown={e => { e.preventDefault(); if (!disabled) onDir(dir); }}
      className="w-12 h-12 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 active:scale-90 touch-none"
    >
      {icon}
    </Button>
  );
}

function DPad({ onDir, disabled }: { onDir: (d: Direction) => void; disabled: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 mt-2">
      <div className="flex justify-center"><DPadBtn dir="up" icon={<ArrowUp className="w-4 h-4" />} onDir={onDir} disabled={disabled} /></div>
      <div className="flex gap-1">
        <DPadBtn dir="left" icon={<ArrowLeft className="w-4 h-4" />} onDir={onDir} disabled={disabled} />
        <div className="w-12 h-12" />
        <DPadBtn dir="right" icon={<ArrowRight className="w-4 h-4" />} onDir={onDir} disabled={disabled} />
      </div>
      <div className="flex justify-center"><DPadBtn dir="down" icon={<ArrowDown className="w-4 h-4" />} onDir={onDir} disabled={disabled} /></div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

const AI_INTERVAL_MS: Record<AIDifficulty, number> = { easy: 2000, medium: 800, hard: 350 };

function blankBoard(): Board {
  return Array.from({ length: 4 }, () => Array(4).fill(0));
}

function endReasonLabel(reason: string | null): string {
  switch (reason) {
    case "tile_2048":     return "Hit 2048 first!";
    case "timeout":       return "Time's up — highest score wins";
    case "no_moves":      return "No moves left";
    case "opponent_left": return "Opponent disconnected";
    default:              return "";
  }
}

export default function Game2048({ socket, roomId, playerId, mode, aiDifficulty = "medium", onLeave }: Game2048Props) {
  const [online, dispatch] = useReducer(onlineReducer, initialOnlineState);
  const [boards, setBoards] = useState<{ p1: Board | null; p2: Board | null }>(() => {
    if (mode === "local" || mode === "ai") {
      return { p1: createBoard(), p2: createBoard() };
    }
    return { p1: null, p2: null };
  });
  const [score, setScore]   = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [status, setStatus] = useState<"playing" | "p1_won" | "p2_won" | "p1_lost" | "p2_lost">("playing");

  const moveCooldown = useRef<{ p1: boolean; p2: boolean }>({ p1: false, p2: false });
  const moveCooldownOnline = useRef(false);
  const touchOrigin  = useRef<{ x: number; y: number } | null>(null);
  const aiLoopRef    = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (mode !== "ai") return;
    if (status !== "playing") { if (aiLoopRef.current) clearInterval(aiLoopRef.current); return; }
    aiLoopRef.current = setInterval(() => {
      setBoards(prev => {
        if (!prev.p2) return prev;
        const dir = aiPickDirection(prev.p2, aiDifficulty);
        const { board: next, score: gained, moved } = applyMove(prev.p2, dir);
        if (!moved) return prev;
        setAiScore(s => s + gained);
        if (hasWon(next)) setStatus("p2_won");
        else if (hasLost(next)) setStatus("p1_won");
        return { ...prev, p2: next };
      });
    }, AI_INTERVAL_MS[aiDifficulty]);
    return () => { if (aiLoopRef.current) clearInterval(aiLoopRef.current); };
  }, [mode, aiDifficulty, status]);

  useEffect(() => {
    if (mode !== "online") return;
    socket.emit("2048:join", { roomId, playerId });
    const onJoined       = () => dispatch({ type: "JOINED" });
    const onPlayerUpdate = (d: { players: PlayerInfo[] }) => dispatch({ type: "PLAYER_UPDATE", players: d.players });
    const onCountdown    = (d: { count: number }) => dispatch({ type: "COUNTDOWN", count: d.count });
    const onStart        = (d: { boards: Record<string, Board>; players: PlayerInfo[] }) => dispatch({ type: "START", boards: d.boards, players: d.players });
    const onBoardUpdate  = (d: { boards: Record<string, Board>; players: PlayerInfo[]; movedBy: string }) => dispatch({ type: "BOARD_UPDATE", boards: d.boards, players: d.players, movedBy: d.movedBy });
    const onGameOver     = (d: { winner: string; reason: string; players: PlayerInfo[]; boards: Record<string, Board> }) => dispatch({ type: "GAME_OVER", winner: d.winner, reason: d.reason, players: d.players, boards: d.boards });
    socket.on("2048:joined", onJoined); socket.on("2048:playerUpdate", onPlayerUpdate);
    socket.on("2048:countdown", onCountdown); socket.on("2048:start", onStart);
    socket.on("2048:boardUpdate", onBoardUpdate); socket.on("2048:gameOver", onGameOver);
    return () => {
      socket.off("2048:joined", onJoined); socket.off("2048:playerUpdate", onPlayerUpdate);
      socket.off("2048:countdown", onCountdown); socket.off("2048:start", onStart);
      socket.off("2048:boardUpdate", onBoardUpdate); socket.off("2048:gameOver", onGameOver);
    };
  }, [socket, roomId, playerId, mode]);

  const moveOffline = useCallback((playerKey: "p1" | "p2", dir: Direction) => {
    if (status !== "playing") return;
    if (moveCooldown.current[playerKey]) return;
    moveCooldown.current[playerKey] = true;
    setTimeout(() => { moveCooldown.current[playerKey] = false; }, 150);
    setBoards(prev => {
      const b = prev[playerKey];
      if (!b) return prev;
      const { board: next, score: gained, moved } = applyMove(b, dir);
      if (!moved) return prev;
      if (playerKey === "p1") setScore(s => s + gained);
      else setAiScore(s => s + gained);
      if (hasWon(next)) setStatus(playerKey === "p1" ? "p1_won" : "p2_won");
      else if (hasLost(next)) setStatus(playerKey === "p1" ? "p1_lost" : "p2_lost");
      return { ...prev, [playerKey]: next };
    });
  }, [status]);

  const moveOnline = useCallback((dir: Direction) => {
    if (online.status !== "playing") return;
    if (moveCooldownOnline.current) return;
    moveCooldownOnline.current = true;
    setTimeout(() => { moveCooldownOnline.current = false; }, 150);
    socket.emit("2048:move", { roomId, direction: dir });
  }, [online.status, socket, roomId]);

  const handleKey = useCallback((e: KeyboardEvent) => {
    const p1Dir = { w: "up", s: "down", a: "left", d: "right" }[e.key] as Direction | undefined;
    const p2Dir = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key] as Direction | undefined;
    if (mode === "online") { const dir = p1Dir || p2Dir; if (dir) { if (p2Dir) e.preventDefault(); moveOnline(dir); } return; }
    if (mode === "ai") { const dir = p1Dir || p2Dir; if (dir) { if (p2Dir) e.preventDefault(); moveOffline("p1", dir); } return; }
    if (mode === "local") { if (p1Dir) moveOffline("p1", p1Dir); if (p2Dir) { e.preventDefault(); moveOffline("p2", p2Dir); } }
  }, [mode, moveOnline, moveOffline]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey, { passive: false });
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  function onTouchStart(e: React.TouchEvent) { touchOrigin.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }
  function onTouchEnd(e: React.TouchEvent) {
    if (!touchOrigin.current) return;
    const dx = e.changedTouches[0].clientX - touchOrigin.current.x;
    const dy = e.changedTouches[0].clientY - touchOrigin.current.y;
    let dir: Direction | null = null;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) dir = dx > 0 ? "right" : "left";
    else if (Math.abs(dy) > 30) dir = dy > 0 ? "down" : "up";
    if (dir) { if (mode === "online") moveOnline(dir); else moveOffline("p1", dir); }
    touchOrigin.current = null;
  }

  function restart() { setBoards({ p1: createBoard(), p2: createBoard() }); setScore(0); setAiScore(0); setStatus("playing"); }

  const isOnline    = mode === "online";
  const myPlayer    = online.players.find(p => p.socketId === socket.id);
  const otherPlayer = online.players.find(p => p.socketId !== socket.id);
  const leftBoard   = isOnline ? (socket.id ? online.boards[socket.id] : null) : boards.p1;
  const rightBoard  = isOnline ? online.boards[otherPlayer?.socketId || "AI"] : boards.p2;

  let p1Win = false, p1Loss = false, p2Win = false, p2Loss = false;
  if (!isOnline) {
    if (status === "p1_won" || status === "p2_lost") { p1Win = true; p2Loss = true; }
    if (status === "p2_won" || status === "p1_lost") { p2Win = true; p1Loss = true; }
  } else if (online.status === "finished") {
    p1Win = online.winner === socket.id;
    p2Win = online.winner !== socket.id && online.winner !== null;
  }

  const modeLabel = mode === "online" ? "2048 Duel" : mode === "ai" ? "2048 vs AI" : "2048 Local";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-6 py-4 select-none w-full max-w-3xl mx-auto px-4"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Header */}
      <div className="flex items-center justify-between w-full">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black italic tracking-tighter text-white uppercase">{modeLabel}</h1>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-white/5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">
              <Zap className="w-2.5 h-2.5 mr-1" />
              {mode === "ai" ? `AI: ${aiDifficulty}` : mode === "local" ? "Local Co-op" : "Online Ranked"}
            </Badge>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onLeave} className="text-muted-foreground hover:text-white opacity-50 hover:opacity-100 rounded-xl font-black uppercase tracking-widest text-xs">
          <LogOut className="w-4 h-4 mr-1" /> Quit
        </Button>
      </div>

      {/* Dual boards */}
      <div className="flex flex-wrap justify-center gap-8 w-full">
        <BoardCard
          board={leftBoard}
          label="You"
          score={isOnline ? (myPlayer?.score ?? 0) : score}
          controls={mode === "local" ? "WASD" : "WASD / Arrows"}
          isWinner={p1Win}
          isLoser={p1Loss}
          isActive={isOnline ? online.lastMover === socket.id : false}
        />
        <BoardCard
          board={rightBoard ?? blankBoard()}
          label={mode === "local" ? "Player 2" : "Opponent AI"}
          score={isOnline ? (otherPlayer?.score ?? 0) : aiScore}
          controls={mode === "local" ? "Arrows" : "Auto"}
          isWinner={p2Win}
          isLoser={p2Loss}
          isActive={isOnline ? online.lastMover === (otherPlayer?.socketId || "AI") : false}
        />
      </div>

      {/* D-Pad (touch) */}
      <DPad
        onDir={isOnline ? moveOnline : (d) => moveOffline("p1", d)}
        disabled={isOnline ? online.status !== "playing" : status !== "playing"}
      />

      {/* Offline: Play Again */}
      <AnimatePresence>
        {!isOnline && status !== "playing" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex gap-4"
          >
            <Button onClick={restart} className="h-12 px-8 rounded-2xl font-black uppercase tracking-widest group">
              <RefreshCw className="mr-2 h-4 w-4 group-hover:rotate-180 transition-transform" />
              Play Again
            </Button>
            <Button variant="ghost" onClick={onLeave} className="h-12 px-8 rounded-2xl font-black uppercase tracking-widest text-muted-foreground hover:text-white">
              <LogOut className="mr-2 h-4 w-4" />
              Quit
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Online overlays */}
      <AnimatePresence>
        {isOnline && online.status === "waiting" && (
          <motion.div
            key="waiting"
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(12px)" }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
          >
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}>
              <Card className="border-white/10 bg-slate-900 shadow-2xl w-80">
                <CardContent className="p-10 flex flex-col items-center gap-6 text-center">
                  <div className="relative">
                    <div className="absolute inset-0 bg-primary/20 blur-3xl" />
                    <Users className="relative w-16 h-16 text-primary animate-pulse" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-2xl font-black italic tracking-tighter text-white uppercase">Awaiting Rival</h2>
                    <p className="text-muted-foreground text-xs font-black uppercase tracking-widest">Share this code with a friend</p>
                    <div className="mt-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 font-mono text-primary font-black text-xl tracking-widest">{roomId}</div>
                  </div>
                  <Button variant="ghost" onClick={onLeave} className="w-full rounded-2xl text-muted-foreground font-black uppercase tracking-widest">
                    <LogOut className="mr-2 h-4 w-4" /> Abort
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}

        {isOnline && online.status === "countdown" && (
          <motion.div
            key="countdown"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md"
          >
            <motion.div
              key={online.countdown}
              initial={{ scale: 3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="text-9xl font-black italic text-primary tracking-tighter"
              style={{ textShadow: "0 0 60px rgba(124,58,237,0.8)" }}
            >
              {online.countdown}
            </motion.div>
          </motion.div>
        )}

        {isOnline && online.status === "finished" && (
          <motion.div
            key="finished"
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(16px)" }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6"
          >
            <motion.div initial={{ scale: 0.9, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: "spring", damping: 15 }}>
              <Card className="w-full max-w-sm border-white/10 bg-slate-900 shadow-[0_0_100px_-20px_rgba(124,58,237,0.3)]">
                <CardContent className="p-10 flex flex-col items-center gap-8">
                  <div className="relative">
                    <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
                    {online.winner === socket.id
                      ? <Trophy className="relative w-16 h-16 text-primary mx-auto" />
                      : <Skull className="relative w-16 h-16 text-rose-500 mx-auto" />
                    }
                  </div>
                  <div className="text-center space-y-2">
                    <h2 className="text-3xl font-black italic tracking-tighter text-white uppercase">
                      {online.winner === socket.id ? "Victory" : "Defeated"}
                    </h2>
                    <p className="text-muted-foreground font-black uppercase tracking-widest text-[10px]">
                      {endReasonLabel(online.endReason)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 w-full">
                    {online.players.map(p => (
                      <div key={p.socketId} className={cn(
                        "p-3 rounded-2xl border text-center",
                        p.socketId === online.winner ? "bg-primary/10 border-primary/40" : "bg-white/5 border-white/5 opacity-50"
                      )}>
                        <div className="text-[9px] font-black uppercase text-muted-foreground">{p.socketId === socket.id ? "You" : "Rival"}</div>
                        <div className="text-xl font-black italic text-white">{p.score.toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-500">
                    <Clock className="w-3 h-3" /> {endReasonLabel(online.endReason)}
                  </div>
                  <Button onClick={onLeave} className="w-full h-12 rounded-2xl font-black uppercase tracking-widest">
                    <LogOut className="mr-2 h-4 w-4" /> Leave Match
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
