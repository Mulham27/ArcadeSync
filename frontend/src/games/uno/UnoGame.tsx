// games/uno/UnoGame.tsx
// Main UNO game component — fully redesigned with a professional table layout.

import { useState } from "react";
import type { GameMode, AIDifficulty } from "../../types/game";
import type { UnoGameState, UnoCard as UnoCardType, UnoColor } from "./unoTypes";
import { getPlayableCards, colorHex } from "./unoLogic";
import { UnoCardComponent, UnoCardBack, ColorPicker } from "./UnoCard";
import { useLocalUno } from "./useLocalUno";
import { useAIUno } from "./useAIUno";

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
  // Fan of face-down cards, max 12 shown
  const shown = Math.min(count, 12);

  return (
    <div className={`flex flex-col items-center gap-2 transition-all duration-300 ${isTheirTurn ? "scale-105" : ""}`}>
      {/* Name badge */}
      <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-bold transition-all
        ${isTheirTurn
          ? "bg-yellow-400/20 border-yellow-400/60 text-yellow-300 shadow-lg shadow-yellow-400/20"
          : "bg-slate-800/70 border-slate-700/50 text-slate-300"}`}>
        {isTheirTurn && <span className="text-yellow-400 animate-pulse text-xs">▶</span>}
        <span>{player.name}</span>
        {player.calledUno && count === 1 && (
          <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-bounce">UNO!</span>
        )}
        <span className="text-yellow-400 font-black text-xs">★{player.score}</span>
      </div>

      {/* Card fan */}
      <div className="relative flex items-end justify-center h-14" style={{ minWidth: `${shown * 14 + 36}px` }}>
        {shown === 0 ? (
          <span className="text-slate-600 text-xs font-semibold">No cards</span>
        ) : (
          Array.from({ length: shown }).map((_, i) => {
            const totalSpread = Math.min(shown * 14, 160);
            const offset = shown > 1 ? (i / (shown - 1)) * totalSpread - totalSpread / 2 : 0;
            const rotate = shown > 1 ? ((i / (shown - 1)) - 0.5) * 24 : 0;
            return (
              <div key={i} className="absolute bottom-0" style={{ left: `calc(50% + ${offset}px - 18px)`, transform: `rotate(${rotate}deg)`, transformOrigin: "bottom center", zIndex: i }}>
                <UnoCardBack size="sm" />
              </div>
            );
          })
        )}
      </div>
      <span className="text-slate-500 text-xs">{count} {count === 1 ? "card" : "cards"}</span>
    </div>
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
    <div className="relative flex items-center justify-center gap-8">

      {/* Direction pill */}
      <div className="flex flex-col items-center gap-1 absolute left-0">
        <div className="w-9 h-9 rounded-full bg-slate-800/80 border border-slate-600 flex items-center justify-center text-lg shadow-lg"
          title={state.direction === 1 ? "Clockwise" : "Counter-clockwise"}>
          {state.direction === 1 ? "↻" : "↺"}
        </div>
        <span className="text-[10px] text-slate-500 font-semibold">DIR</span>
      </div>

      {/* Draw pile */}
      <div className="flex flex-col items-center gap-2">
        <div
          onClick={isMyTurn && !hasJustDrawn ? onDraw : undefined}
          className={`relative transition-all duration-200
            ${isMyTurn && !hasJustDrawn ? "cursor-pointer hover:-translate-y-2 hover:drop-shadow-[0_8px_16px_rgba(99,102,241,0.6)]" : "cursor-default"}`}
        >
          <UnoCardBack size="lg" />
          {/* Card count bubble */}
          <div className="absolute -top-2 -right-2 min-w-[22px] h-[22px] rounded-full
            bg-slate-700 border-2 border-slate-500 flex items-center justify-center
            text-[11px] font-black text-slate-200 px-1 shadow">
            {state.deck.length}
          </div>
          {/* Stacked effect */}
          <div className="absolute -z-10 top-1 left-1 w-full h-full rounded-xl bg-slate-700 border border-slate-600" />
          <div className="absolute -z-20 top-2 left-2 w-full h-full rounded-xl bg-slate-800 border border-slate-600" />
        </div>
        <div className="text-center">
          <span className="text-xs font-semibold text-slate-400">Draw Pile</span>
          {isMyTurn && !hasJustDrawn && (
            <div className="text-[10px] text-indigo-400 font-bold animate-pulse mt-0.5">Tap to draw</div>
          )}
        </div>
      </div>

      {/* Discard pile */}
      <div className="flex flex-col items-center gap-2">
        <div className="relative">
          <UnoCardComponent card={topCard} size="lg" />
          {/* Extra cards peeking behind */}
          {state.discardPile.length > 1 && (
            <>
              <div className="absolute -z-10 -top-1 -left-1 w-full h-full rounded-xl bg-slate-700/60 border border-slate-600/50" />
              <div className="absolute -z-20 -top-2 -left-2 w-full h-full rounded-xl bg-slate-800/40 border border-slate-600/30" />
            </>
          )}
        </div>
        <span className="text-xs font-semibold text-slate-400">Discard Pile</span>
      </div>

      {/* Current color indicator */}
      <div className="flex flex-col items-center gap-1.5 absolute right-0">
        <div
          className="w-11 h-11 rounded-full border-4 border-slate-900 shadow-xl ring-2 ring-white/10 transition-all duration-500"
          style={{ background: currentHex, boxShadow: `0 0 20px ${currentHex}88` }}
          title={`Active color: ${state.currentColor}`}
        />
        <span className="text-[10px] font-bold capitalize text-slate-400">{state.currentColor}</span>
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
    <div className="flex flex-col items-center gap-3 w-full">

      {/* Player label bar */}
      <div className="flex items-center justify-between w-full max-w-lg px-1">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isMyTurn ? "bg-emerald-400 animate-pulse" : "bg-slate-600"}`} />
          <span className="text-sm font-bold text-slate-300">{player.name}</span>
          <span className="text-yellow-400 font-black text-xs">★{player.score}</span>
          <span className="text-slate-500 text-xs">({player.hand.length} cards)</span>
        </div>

        {/* UNO! button — appears when 1 card & hasn't called it yet */}
        {player.hand.length === 1 && !player.calledUno && isMyTurn && (
          <button onClick={onCallUno}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-red-500 to-red-700
              text-white font-black text-sm animate-bounce shadow-lg shadow-red-500/40
              hover:shadow-red-500/70 active:scale-95 transition-all border border-red-400/50">
            🎴 UNO!
          </button>
        )}
        {player.calledUno && player.hand.length === 1 && (
          <span className="px-3 py-1 rounded-full bg-red-900/50 border border-red-500/40 text-red-400 text-xs font-black">
            ✓ UNO Called!
          </span>
        )}
      </div>

      {/* Hand of cards — horizontal scroll */}
      <div className="w-full overflow-x-auto pb-3 pt-1 px-2">
        <div className="flex gap-2 w-max mx-auto" style={{ paddingBottom: "4px" }}>
          {player.hand.map(card => {
            const isPlayable = playableIds.has(card.id);
            const isDrawnCard = card.id === drawnCard;
            return (
              <div key={card.id} className="relative flex-shrink-0">
                {isDrawnCard && (
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-black text-indigo-400 whitespace-nowrap animate-pulse">
                    DRAWN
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
              </div>
            );
          })}
        </div>
      </div>

      {/* Action buttons */}
      {isMyTurn && (
        <div className="flex items-center gap-3 flex-wrap justify-center">
          {selectedCardId && (
            <button onClick={onPlaySelected}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500
                text-white font-black text-sm shadow-lg shadow-emerald-500/30
                hover:shadow-emerald-500/50 hover:scale-105 active:scale-95 transition-all">
              ▶ Play Card
            </button>
          )}
          {hasJustDrawn && drawnIsPlayable && !selectedCardId && (
            <button onClick={() => drawnCard && onCardClick(player.hand.find(c => c.id === drawnCard)!)}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500
                text-white font-black text-sm shadow-lg shadow-indigo-500/30
                hover:scale-105 active:scale-95 transition-all">
              ▶ Play Drawn Card
            </button>
          )}
          {!hasJustDrawn && !selectedCardId && (
            <button onClick={onDraw}
              className="px-6 py-2.5 rounded-xl bg-slate-700 border border-slate-600
                text-slate-200 font-bold text-sm hover:bg-slate-600 hover:scale-105 active:scale-95 transition-all">
              🃏 Draw Card
            </button>
          )}
          {hasJustDrawn && (
            <button onClick={onPass}
              className="px-6 py-2.5 rounded-xl bg-slate-700 border border-slate-600
                text-slate-200 font-bold text-sm hover:bg-slate-600 hover:scale-105 active:scale-95 transition-all">
              ⏭ Pass Turn
            </button>
          )}
        </div>
      )}

      {/* Waiting message when not your turn */}
      {!isMyTurn && (
        <p className="text-slate-500 text-xs font-semibold animate-pulse">
          Waiting for other player…
        </p>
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
      onPlayCard(card.id); // triggers color picker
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
    <div className="flex flex-col w-full select-none relative min-h-0 gap-0">

      {/* Color picker modal */}
      {state.phase === "picking_color" && state.currentPlayerIndex === humanPlayerIndex && (
        <ColorPicker onChoose={onChooseColor} />
      )}

      {/* ── Game Over overlay ─────────────────────────────────────────── */}
      {state.phase === "game_over" && state.winner !== null && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center
          bg-slate-950/95 backdrop-blur-xl rounded-2xl gap-5 animate-fade-in">
          <div className="text-7xl animate-bounce">{isWinner ? "🏆" : "😔"}</div>
          <div className="text-center">
            <h2 className="text-4xl font-black text-white mb-1">
              {isWinner ? "You Win!" : `${winnerName} Wins!`}
            </h2>
            <p className="text-slate-400 text-sm">
              {isWinner ? "Incredible! You emptied your hand!" : "Better luck next round!"}
            </p>
          </div>
          {/* Scoreboard */}
          <div className="flex gap-3 flex-wrap justify-center">
            {state.players.map(p => (
              <div key={p.id}
                className={`px-4 py-2.5 rounded-xl border text-center min-w-[80px]
                  ${p.id === state.winner
                    ? "bg-yellow-400/20 border-yellow-400/50"
                    : "bg-slate-800 border-slate-700"}`}>
                <div className="text-xs text-slate-400 font-semibold">{p.name}</div>
                <div className={`text-2xl font-black ${p.id === state.winner ? "text-yellow-400" : "text-white"}`}>
                  {p.score}<span className="text-sm font-bold ml-0.5">W</span>
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={onRestart}
              className="px-7 py-3 rounded-2xl bg-gradient-to-r from-red-500 to-orange-500
                text-white font-black hover:opacity-90 hover:scale-105 active:scale-95 transition-all shadow-xl">
              🔄 Play Again
            </button>
            <button onClick={onLeave}
              className="px-7 py-3 rounded-2xl bg-slate-800 border border-slate-700
                text-slate-300 font-bold hover:bg-slate-700 active:scale-95 transition-all">
              🚪 Leave
            </button>
          </div>
        </div>
      )}

      {/* ── Turn Banner ──────────────────────────────────────────────── */}
      <div className={`flex items-center justify-between px-4 py-2 rounded-xl mb-3 border transition-all duration-300
        ${isMyTurn
          ? "bg-emerald-900/40 border-emerald-500/50"
          : isAIThinking
          ? "bg-purple-900/30 border-purple-500/30"
          : "bg-slate-800/40 border-slate-700/30"}`}>
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${isMyTurn ? "bg-emerald-400 animate-pulse" : isAIThinking ? "bg-purple-400 animate-pulse" : "bg-slate-600"}`} />
          <span className={`text-sm font-bold ${isMyTurn ? "text-emerald-300" : "text-slate-400"}`}>
            {isMyTurn ? "Your Turn!" : isAIThinking ? "AI is thinking…" : `${state.players[state.currentPlayerIndex]?.name}'s turn`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-500 text-xs">Round {state.roundsPlayed + 1}</span>
          <button onClick={onLeave}
            className="text-slate-600 hover:text-slate-300 text-xs font-bold transition-colors px-2 py-1">
            ✕ Leave
          </button>
        </div>
      </div>

      {/* ── Opponent zone ─────────────────────────────────────────────── */}
      <div className="flex justify-center gap-8 mb-4">
        {opponents.map(opp => (
          <OpponentZone
            key={opp.id}
            player={opp}
            isTheirTurn={state.currentPlayerIndex === opp.id}
          />
        ))}
      </div>

      {/* ── Table surface (green felt) ─────────────────────────────── */}
      <div className="relative rounded-2xl p-5 mb-4 mx-1 border border-slate-600/30"
        style={{
          background: "radial-gradient(ellipse at center, #14532d66 0%, #052e1655 60%, #0f172a44 100%)",
          boxShadow: "inset 0 2px 20px rgba(0,0,0,0.4)",
        }}>
        <TableCenter
          state={state}
          isMyTurn={isMyTurn}
          hasJustDrawn={hasJustDrawn}
          onDraw={onDraw}
        />
      </div>

      {/* ── Action log ────────────────────────────────────────────────── */}
      <div className="flex items-center justify-center gap-2 mb-3 px-2">
        <div className="flex-1 text-center px-3 py-1.5 rounded-xl bg-slate-800/60 border border-slate-700/30">
          <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{state.lastAction}</p>
        </div>
      </div>

      {/* ── Divider ────────────────────────────────────────────────────── */}
      <div className="h-px bg-gradient-to-r from-transparent via-slate-600/40 to-transparent mb-3" />

      {/* ── My hand ───────────────────────────────────────────────────── */}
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
    </div>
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
    <div className="flex flex-col items-center gap-6 text-center animate-fade-in py-4">
      <div className="text-6xl animate-bounce">🃏</div>
      <div>
        <h2 className="text-2xl font-black text-white mb-2">Online UNO</h2>
        <p className="text-slate-400 text-sm max-w-xs leading-relaxed">
          Online multiplayer for UNO requires a dedicated card game backend — coming soon!
        </p>
      </div>
      <div className="px-6 py-4 rounded-2xl bg-slate-800/60 border border-slate-700/50 text-left max-w-xs w-full">
        <p className="text-slate-400 text-xs font-semibold mb-3 uppercase tracking-wider">Planned features</p>
        <ul className="flex flex-col gap-2 text-sm text-slate-300">
          {["🌐 Real-time room creation", "👥 2–4 players online", "🔔 UNO call enforcement", "💬 In-game chat"].map(f => (
            <li key={f} className="flex items-center gap-2">{f}</li>
          ))}
        </ul>
      </div>
      <button onClick={onLeave}
        className="px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-orange-500
          text-white font-bold hover:opacity-90 active:scale-95 transition-all shadow-xl">
        🚪 Back to Menu
      </button>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export default function UnoGame({ mode, difficulty = "medium", onLeave }: UnoGameProps) {
  if (mode === "local")  return <LocalUnoView onLeave={onLeave} />;
  if (mode === "ai")     return <AIUnoView difficulty={difficulty} onLeave={onLeave} />;
  return <OnlineUnoPlaceholder onLeave={onLeave} />;
}
