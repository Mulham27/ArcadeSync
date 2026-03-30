import { motion, AnimatePresence } from "framer-motion";
import Square from "./Square";
import type { TicTacToeGameState, Player } from "@/types/game";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RefreshCw, LogOut, Trophy, Users, Zap } from "@/lib/icons";

const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function getWinningIndices(board: string[]): number[] {
  for (const pattern of WIN_PATTERNS) {
    const [a, b, c] = pattern;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return pattern;
    }
  }
  return [];
}

interface BoardProps {
  gameState: TicTacToeGameState;
  mySymbol: Player | null;
  onMove: (index: number) => void;
  onRestart: () => void;
  onLeave: () => void;
  isAIThinking?: boolean;
  nameX?: string;
  nameO?: string;
}

export default function Board({ 
  gameState, 
  mySymbol, 
  onMove, 
  onRestart, 
  onLeave, 
  isAIThinking, 
  nameX = "Player X", 
  nameO = "Player O" 
}: BoardProps) {
  const { board, currentPlayer, winner, gameOver } = gameState;
  const isMyTurn = mySymbol
    ? mySymbol === currentPlayer && !gameOver && !isAIThinking
    : !gameOver && !isAIThinking;

  const winningIndices = gameOver && winner && winner !== "draw" ? getWinningIndices(board) : [];

  // Status computation
  const getStatus = () => {
    if (isAIThinking && !gameOver) return { text: "AI is computing...", color: "text-primary", icon: Zap };
    if (gameOver) {
      if (winner === "draw") return { text: "Draw Mission", color: "text-amber-400", icon: Users };
      const isWinner = mySymbol ? winner === mySymbol : true;
      return { 
        text: isWinner ? "Victory Achieved!" : "Defeat", 
        color: isWinner ? "text-emerald-400" : "text-rose-400",
        icon: Trophy 
      };
    }
    const isPlayerTurn = mySymbol ? isMyTurn : true;
    return { 
      text: isPlayerTurn ? "Your Turn" : `${currentPlayer === "X" ? nameX : nameO}'s Turn`, 
      color: isPlayerTurn ? "text-indigo-400" : "text-slate-400",
      icon: Users 
    };
  };

  const status = getStatus();
  const StatusIcon = status.icon;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center gap-8 w-full"
    >
      {/* HUD Header */}
      <div className="w-full flex items-center justify-between px-2">
        <div className="flex flex-col gap-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={status.text}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="flex items-center gap-2"
            >
              <StatusIcon className={cn("w-4 h-4", status.color)} />
              <span className={cn("text-xs font-black uppercase tracking-[0.2em]", status.color)}>
                {status.text}
              </span>
            </motion.div>
          </AnimatePresence>
        </div>

        {mySymbol && (
          <Badge variant="outline" className={cn(
            "rounded-xl px-3 py-1 border-white/10 font-black tracking-widest",
            mySymbol === "X" ? "text-rose-400 bg-rose-500/5" : "text-emerald-400 bg-emerald-500/5"
          )}>
            YOU: {mySymbol}
          </Badge>
        )}
      </div>

      {/* Scoreboard Card */}
      <Card className="w-full bg-slate-900/40 border-white/5 overflow-hidden">
        <CardContent className="p-0">
          <div className="grid grid-cols-3 h-20">
            <div className="flex flex-col items-center justify-center border-r border-white/5 group">
              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest mb-1">{nameX}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-rose-500">{gameState.scores.X}</span>
                <span className="text-[10px] font-bold text-rose-500/40">X</span>
              </div>
              {currentPlayer === "X" && !gameOver && (
                <motion.div layoutId="turn-indicator" className="absolute bottom-0 w-12 h-1 bg-rose-500 rounded-t-full shadow-[0_0_10px_rgba(244,63,94,0.5)]" />
              )}
            </div>

            <div className="flex flex-col items-center justify-center border-r border-white/5 bg-white/[0.02]">
              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest mb-1">Draws</span>
              <span className="text-2xl font-black text-indigo-400">{gameState.scores.draws}</span>
            </div>

            <div className="flex flex-col items-center justify-center relative">
              <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest mb-1">{nameO}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-emerald-500">{gameState.scores.O}</span>
                <span className="text-[10px] font-bold text-emerald-500/40">O</span>
              </div>
              {currentPlayer === "O" && !gameOver && (
                <motion.div layoutId="turn-indicator" className="absolute bottom-0 w-12 h-1 bg-emerald-500 rounded-t-full shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid Container */}
      <div className="relative p-4 rounded-[2.5rem] bg-slate-900/20 border border-white/5 backdrop-blur-sm">
        <div className="grid grid-cols-3 gap-3 w-72 h-72">
          {board.map((cell: string, i: number) => (
            <Square
              key={i}
              index={i}
              value={cell}
              onClick={onMove}
              disabled={!isMyTurn || gameOver || cell !== ""}
              isWinner={winningIndices.includes(i)}
            />
          ))}
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex gap-4 w-full pt-4">
        {gameOver && (
          <Button
            onClick={onRestart}
            className="flex-1 h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-bold shadow-lg shadow-indigo-600/20 group"
          >
            <RefreshCw className="mr-2 h-4 w-4 transition-transform group-hover:rotate-180" />
            Rematch
          </Button>
        )}
        <Button
          variant="secondary"
          onClick={onLeave}
          className="flex-1 h-14 rounded-2xl bg-slate-800 hover:bg-slate-700 font-bold border-white/5"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Quit Game
        </Button>
      </div>
    </motion.div>
  );
}
