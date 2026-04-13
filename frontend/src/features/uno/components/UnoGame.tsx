import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, LogOut, Trophy, ShieldCheck, Zap, Globe, MessageSquare, ArrowRight } from "@/lib/icons";
import type { GameMode, AIDifficulty } from "@/types/game";
import type { UnoGameState, UnoCard as UnoCardType, UnoColor } from "../types";
import { getPlayableCards, colorHex } from "../utils/unoLogic";
import { UnoCardComponent, UnoCardBack, ColorPicker } from "./UnoCard";
import { useLocalUno } from "../hooks/useLocalUno";
import { useAIUno } from "../hooks/useAIUno";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface UnoGameProps {
  mode: GameMode;
  difficulty?: AIDifficulty;
  onLeave: () => void;
}

// ── Opponent zone (top of table) ──────────────────────────────────────────────

function OpponentZone({ player, isTheirTurn }: {
  player: { name: string; hand: unknown[]; score: number; calledUno: boolean };
  isTheirTurn: boolean;
}) {
  const count = player.hand.length;
  const shown = Math.min(count, 12);

  return (
    <motion.div 
      animate={{ scale: isTheirTurn ? 1.05 : 1 }}
      className="flex flex-col items-center gap-3"
    >
      <div className={cn(
        "flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-black transition-all duration-500",
        isTheirTurn
          ? "bg-primary/20 border-primary/50 text-primary shadow-[0_0_20px_rgba(124,58,237,0.3)]"
          : "bg-slate-900/60 border-white/5 text-muted-foreground"
      )}>
        {isTheirTurn && <Zap className="w-3 h-3 animate-pulse text-primary" />}
        <span className="uppercase tracking-widest">{player.name}</span>
        {player.calledUno && count === 1 && (
          <Badge variant="destructive" className="h-4 px-1.5 text-[8px] animate-bounce">UNO!</Badge>
        )}
        <div className="flex items-center gap-1 ml-1 opacity-60">
          <Trophy className="w-2.5 h-2.5" />
          <span>{player.score}</span>
        </div>
      </div>

      <div className="relative flex items-end justify-center h-16" style={{ minWidth: `${shown * 16 + 40}px` }}>
        <AnimatePresence>
          {Array.from({ length: shown }).map((_, i) => {
            const totalSpread = Math.min(shown * 16, 180);
            const offset = shown > 1 ? (i / (shown - 1)) * totalSpread - totalSpread / 2 : 0;
            const rotate = shown > 1 ? ((i / (shown - 1)) - 0.5) * 30 : 0;
            return (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, x: offset, rotate }}
                className="absolute origin-bottom"
                style={{ zIndex: i }}
              >
                <UnoCardBack size="sm" />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">
        {count} {count === 1 ? "Unit" : "Units"}
      </span>
    </motion.div>
  );
}

// ── Center table zone ─────────────────────────────────────────────────────────

function TableCenter({
  state, isMyTurn, hasJustDrawn, onDraw,
}: {
  state: UnoGameState;
  isMyTurn: boolean;
  hasJustDrawn: boolean;
  onDraw: () => void;
}) {
  const topCard = state.discardPile[state.discardPile.length - 1];
  const currentHex = colorHex(state.currentColor);

  return (
    <div className="relative flex items-center justify-center gap-12 py-4">
      {/* Direction Orbit */}
      <div className="absolute inset-0 pointer-events-none">
         <motion.div 
           animate={{ rotate: state.direction === 1 ? 360 : -360 }}
           transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
           className="w-full h-full border border-dashed border-white/5 rounded-full opacity-50"
         />
      </div>

      {/* Draw pile */}
      <div className="flex flex-col items-center gap-3 z-10">
        <motion.div
          whileHover={isMyTurn && !hasJustDrawn ? { y: -5, scale: 1.05 } : {}}
          whileTap={isMyTurn && !hasJustDrawn ? { scale: 0.95 } : {}}
          onClick={isMyTurn && !hasJustDrawn ? onDraw : undefined}
          className={cn(
            "relative transition-all duration-300",
            isMyTurn && !hasJustDrawn ? "cursor-pointer" : "cursor-default grayscale opacity-60"
          )}
        >
          <UnoCardBack size="lg" />
          <div className="absolute -top-3 -right-3 min-w-[28px] h-[28px] rounded-xl
            bg-slate-900 border border-white/20 flex items-center justify-center
            text-[12px] font-black text-white px-2 shadow-2xl">
            {state.deck.length}
          </div>
          {/* Visual Stack */}
          <div className="absolute -z-10 translate-x-1 translate-y-1 w-full h-full rounded-2xl bg-slate-800 border border-white/5" />
          <div className="absolute -z-20 translate-x-2 translate-y-2 w-full h-full rounded-2xl bg-slate-900 border border-white/5" />
        </motion.div>
        <div className="text-center space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Logistics</span>
          {isMyTurn && !hasJustDrawn && (
            <div className="text-[9px] text-primary font-black animate-pulse uppercase tracking-wider">Acquire Unit</div>
          )}
        </div>
      </div>

      {/* Discard pile */}
      <div className="flex flex-col items-center gap-3 z-10">
        <div className="relative">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={topCard.id}
              initial={{ scale: 0.8, opacity: 0, rotate: -15 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              className="relative"
            >
              <UnoCardComponent card={topCard} size="lg" />
            </motion.div>
          </AnimatePresence>
          {state.discardPile.length > 1 && (
            <>
              <div className="absolute -z-10 translate-x-1 -translate-y-1 w-full h-full rounded-2xl bg-slate-800/60 border border-white/5" />
              <div className="absolute -z-20 translate-x-2 -translate-y-2 w-full h-full rounded-2xl bg-slate-900/40 border border-white/5" />
            </>
          )}
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Current Field</span>
      </div>

      {/* Current color indicator */}
      <div className="absolute right-0 flex flex-col items-center gap-2">
        <motion.div
          animate={{ boxShadow: `0 0 30px ${currentHex}66` }}
          className="w-14 h-14 rounded-2xl border-4 border-slate-950 shadow-2xl transition-all duration-700"
          style={{ background: currentHex }}
        />
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{state.currentColor}</span>
      </div>
    </div>
  );
}

// ── Player hand ───────────────────────────────────────────────────────────────

function PlayerHand({
  player, isMyTurn, playableIds, selectedCardId, drawnCard,
  onCardClick, onPlaySelected, onDraw, onPass, onCallUno, hasJustDrawn,
}: {
  player: UnoGameState["players"][number];
  isMyTurn: boolean;
  playableIds: Set<string>;
  selectedCardId: string | null;
  drawnCard: string | null;
  onCardClick: (card: UnoCardType) => void;
  onPlaySelected: () => void;
  onDraw: () => void;
  onPass: () => void;
  onCallUno: () => void;
  hasJustDrawn: boolean;
}) {
  const drawnIsPlayable = drawnCard ? playableIds.has(drawnCard) : false;

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <div className="flex items-center justify-between w-full max-w-2xl px-4">
        <div className="flex items-center gap-4">
          <Badge variant={isMyTurn ? "default" : "outline"} className={cn(
             "rounded-xl px-3 py-1 font-black tracking-widest uppercase transition-all duration-500",
             isMyTurn ? "bg-primary shadow-[0_0_15px_rgba(124,58,237,0.4)]" : "border-white/5 text-muted-foreground opacity-50"
          )}>
            {player.name}
          </Badge>
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-500 tracking-tighter italic">
            <Trophy className="w-3 h-3" />
            {player.score} PTS
            <span className="mx-2 opacity-20">/</span>
            <ArrowRight className="w-3 h-3" />
            {player.hand.length} UNITS
          </div>
        </div>

        <AnimatePresence>
          {player.hand.length === 1 && !player.calledUno && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
            >
              <Button 
                onClick={onCallUno}
                variant="destructive"
                className="rounded-2xl font-black uppercase tracking-widest italic animate-pulse"
              >
                CALL UNO!
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="w-full relative px-8">
        <div className="w-full overflow-x-auto pb-6 scrollbar-hide">
          <motion.div 
            className="flex gap-4 w-max mx-auto px-4"
          >
            <AnimatePresence mode="popLayout">
              {player.hand.map((card, i) => {
                const isPlayable = playableIds.has(card.id);
                const isDrawn = card.id === drawnCard;
                return (
                  <motion.div 
                    key={card.id}
                    layout
                    initial={{ opacity: 0, y: 30, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.1, y: -50 }}
                    transition={{ delay: i * 0.05 }}
                    className="relative"
                  >
                    {isDrawn && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                        <Badge className="bg-indigo-600 text-[8px] font-black py-0 px-1.5">NEW</Badge>
                      </div>
                    )}
                    <UnoCardComponent
                      card={card}
                      size="md"
                      disabled={!isMyTurn || !isPlayable}
                      selected={selectedCardId === card.id}
                      playable={isMyTurn && isPlayable}
                      onClick={() => onCardClick(card)}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      {isMyTurn && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          {selectedCardId && (
            <Button onClick={onPlaySelected} className="h-12 px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-500 font-black uppercase tracking-widest shadow-lg shadow-emerald-600/20">
              Deploy Unit
            </Button>
          )}
          {hasJustDrawn && drawnIsPlayable && !selectedCardId && (
            <Button onClick={() => drawnCard && onCardClick(player.hand.find(c => c.id === drawnCard)!)} 
              className="h-12 px-8 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-black uppercase tracking-widest">
              Deploy New Unit
            </Button>
          )}
          {!hasJustDrawn && !selectedCardId && (
            <Button variant="secondary" onClick={onDraw} className="h-12 px-8 rounded-2xl bg-slate-800 hover:bg-slate-700 font-black uppercase tracking-widest border-white/5">
              Acquire Module
            </Button>
          )}
          {hasJustDrawn && (
            <Button variant="outline" onClick={onPass} className="h-12 px-8 rounded-2xl border-white/10 font-black uppercase tracking-widest text-muted-foreground hover:text-white">
              Pass Signal
            </Button>
          )}
        </motion.div>
      )}

      {!isMyTurn && (
        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-slate-700 italic">
          <Globe className="w-3 h-3" />
          Synchronizing Neural Interface
        </div>
      )}
    </div>
  );
}

// ── Full Board View ────────────────────────────────────────────────────────────

interface BoardViewProps {
  state: UnoGameState;
  drawnCard: string | null;
  isAIThinking?: boolean;
  humanPlayerIndex: number;
  onPlayCard: (cardId: string, color?: UnoColor) => void;
  onChooseColor: (color: UnoColor) => void;
  onDraw: () => void;
  onPass: () => void;
  onCallUno: () => void;
  onRestart: () => void;
  onLeave: () => void;
}

function BoardView({
  state, drawnCard, isAIThinking, humanPlayerIndex,
  onPlayCard, onChooseColor, onDraw, onPass, onCallUno, onRestart, onLeave,
}: BoardViewProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const myPlayer = state.players[humanPlayerIndex];
  const isMyTurn = state.currentPlayerIndex === humanPlayerIndex && state.phase === "playing";
  const topCard = state.discardPile[state.discardPile.length - 1];
  const playable = isMyTurn ? getPlayableCards(myPlayer.hand, topCard, state.currentColor) : [];
  const playableIds = new Set(playable.map(c => c.id));
  const hasJustDrawn = drawnCard !== null;

  const opponents = state.players.filter(p => p.id !== humanPlayerIndex);

  const handleCardClick = (card: UnoCardType) => {
    if (!isMyTurn || !playableIds.has(card.id)) return;
    if (card.color === "wild") {
      onPlayCard(card.id);
    } else {
      if (selectedCardId === card.id) {
        onPlayCard(card.id);
        setSelectedCardId(null);
      } else {
        setSelectedCardId(card.id);
      }
    }
  };

  const handlePlaySelected = () => {
    if (!selectedCardId) return;
    onPlayCard(selectedCardId);
    setSelectedCardId(null);
  };

  const winnerName = state.winner !== null ? state.players[state.winner]?.name : null;
  const isWinner = state.winner === humanPlayerIndex;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col w-full gap-4 relative min-h-0"
    >
      <AnimatePresence>
        {state.phase === "picking_color" && state.currentPlayerIndex === humanPlayerIndex && (
          <motion.div 
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(12px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-6"
          >
             <div className="text-center space-y-6">
                <div className="space-y-1">
                  <h3 className="text-2xl font-black italic tracking-tighter uppercase text-white">Override Color</h3>
                  <p className="text-muted-foreground text-[10px] font-black uppercase tracking-widest">Identify target module signature</p>
                </div>
                <ColorPicker onChoose={onChooseColor} />
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state.phase === "game_over" && state.winner !== null && (
          <motion.div 
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(16px)" }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: "spring", damping: 15 }}
            >
              <Card className="w-full max-w-[400px] border-white/10 bg-slate-900 shadow-[0_0_100px_-20px_rgba(124,58,237,0.3)]">
                <CardContent className="p-10 flex flex-col items-center gap-8">
                  <div className="relative">
                    <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
                    <Trophy className={cn("relative w-20 h-20 mx-auto", isWinner ? "text-primary" : "text-slate-600")} />
                  </div>
                  
                  <div className="text-center space-y-2">
                    <h2 className="text-4xl font-black italic tracking-tighter text-white uppercase">
                      {isWinner ? "System Champion" : "Neural Link Severed"}
                    </h2>
                    <p className="text-muted-foreground font-black uppercase tracking-[0.2em] text-[10px]">
                      {isWinner ? "Module extraction successful" : `Target ${winnerName} remains active`}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 w-full">
                    {state.players.map(p => (
                      <div key={p.id} className={cn(
                        "p-4 rounded-2xl border transition-all duration-500",
                        p.id === state.winner ? "bg-primary/10 border-primary/40" : "bg-white/5 border-white/5 opacity-50"
                      )}>
                        <div className="text-[9px] font-black uppercase text-muted-foreground mb-1">{p.name}</div>
                        <div className="text-2xl font-black italic text-white leading-none">{p.score}</div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-3 w-full">
                    <Button onClick={onRestart} className="h-14 rounded-2xl bg-primary hover:bg-primary/80 font-black uppercase tracking-widest italic group">
                      <RefreshCw className="mr-3 h-5 w-5 group-hover:rotate-180 transition-transform" />
                      Restart Simulation
                    </Button>
                    <Button variant="ghost" onClick={onLeave} className="h-14 rounded-2xl text-muted-foreground hover:text-white font-black uppercase tracking-widest">
                      <LogOut className="mr-3 h-5 w-5" />
                      Deactivate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-center gap-3 py-2 px-6 rounded-2xl bg-white/5 border border-white/5 backdrop-blur-sm">
          <div className={cn(
            "w-2 h-2 rounded-full",
            isMyTurn ? "bg-emerald-500 animate-pulse" : isAIThinking ? "bg-primary animate-pulse" : "bg-slate-700"
          )} />
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">
            {isMyTurn ? "Local Interface Command" : isAIThinking ? "AI Processor Executing" : `Awaiting ${state.players[state.currentPlayerIndex]?.name} Action`}
          </span>
      </div>

      <div className="flex justify-center gap-10 mb-2">
        {opponents.map(opp => (
          <OpponentZone
            key={opp.id}
            player={opp}
            isTheirTurn={state.currentPlayerIndex === opp.id}
          />
        ))}
      </div>

      <div className="relative rounded-[3rem] p-8 border border-white/5 shadow-2xl overflow-hidden"
        style={{
          background: "radial-gradient(circle at center, #1e293b 0%, #020617 100%)",
        }}>
        <div className="absolute inset-0 bg-blue-900/5 backdrop-blur-[2px]" />
        <TableCenter
          state={state}
          isMyTurn={isMyTurn}
          hasJustDrawn={hasJustDrawn}
          onDraw={onDraw}
        />
      </div>

      <div className="flex items-center justify-center gap-3 px-6 py-3 rounded-2xl bg-white/5 border border-white/5">
          <MessageSquare className="w-3 h-3 text-slate-500" />
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 italic">
            LOG: {state.lastAction || "Awaiting initialization..."}
          </p>
      </div>

      <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-2" />

      <PlayerHand
        player={myPlayer}
        isMyTurn={isMyTurn}
        playableIds={playableIds}
        selectedCardId={selectedCardId}
        drawnCard={drawnCard}
        onCardClick={handleCardClick}
        onPlaySelected={handlePlaySelected}
        onDraw={onDraw}
        onPass={onPass}
        onCallUno={onCallUno}
        hasJustDrawn={hasJustDrawn}
      />
    </motion.div>
  );
}

// ── Mode wrappers ─────────────────────────────────────────────────────────────

function LocalUnoView({ onLeave }: { onLeave: () => void }) {
  const { state, drawnCard, handlePlayCard, handleChooseColor, handleDraw, handlePass, handleCallUno, restart } = useLocalUno(2);
  return (
    <BoardView
      state={state} drawnCard={drawnCard}
      humanPlayerIndex={state.currentPlayerIndex}
      onPlayCard={handlePlayCard} onChooseColor={handleChooseColor}
      onDraw={handleDraw} onPass={handlePass} onCallUno={handleCallUno}
      onRestart={restart} onLeave={onLeave}
    />
  );
}

function AIUnoView({ difficulty, onLeave }: { difficulty: AIDifficulty; onLeave: () => void }) {
  const { state, drawnCard, isAIThinking, handlePlayCard, handleChooseColor, handleDraw, handlePass, handleCallUno, restart } = useAIUno(difficulty);
  return (
    <BoardView
      state={state} drawnCard={drawnCard} isAIThinking={isAIThinking}
      humanPlayerIndex={0}
      onPlayCard={handlePlayCard} onChooseColor={handleChooseColor}
      onDraw={handleDraw} onPass={handlePass} onCallUno={handleCallUno}
      onRestart={restart} onLeave={onLeave}
    />
  );
}

function OnlineUnoPlaceholder({ onLeave }: { onLeave: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-10 py-12 text-center"
    >
      <div className="relative">
        <div className="absolute inset-0 bg-primary/20 blur-3xl animate-pulse" />
        <Globe className="relative w-20 h-20 text-primary animate-spin-slow" />
      </div>
      <div className="space-y-4 max-w-md">
        <h2 className="text-3xl font-black italic tracking-tighter uppercase text-white">Global Multiplayer</h2>
        <p className="text-muted-foreground text-sm font-medium leading-relaxed">
          The international UNO network is currently undergoing a core update. Stand by for real-time synchronization capabilities.
        </p>
      </div>
      <Card className="w-full max-w-sm border-white/5 bg-white/[0.02]">
        <CardContent className="p-6 text-left">
          <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-4">Development Roadmap</div>
          <ul className="space-y-4">
            {["Real-time Room Extraction", "Global Rival Matchmaking", "Encrypted Phase Signals", "Tactical Interface Feed"].map(item => (
              <li key={item} className="flex items-center gap-3 text-xs font-black text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Button variant="secondary" onClick={onLeave} className="h-14 px-10 rounded-2xl font-black uppercase tracking-widest italic group">
        <LogOut className="mr-3 h-5 w-5 group-hover:-translate-x-1 transition-transform" />
        Abandone Terminal
      </Button>
    </motion.div>
  );
}

export default function UnoGame({ mode, difficulty = "medium", onLeave }: UnoGameProps) {
  if (mode === "local")  return <LocalUnoView onLeave={onLeave} />;
  if (mode === "ai")     return <AIUnoView difficulty={difficulty} onLeave={onLeave} />;
  return <OnlineUnoPlaceholder onLeave={onLeave} />;
}
