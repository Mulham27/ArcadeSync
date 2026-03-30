// GameSelect.tsx
// Choose which game to play: Tic-Tac-Toe, Snake, or Pac-Man.

import type { GameType } from "../types/game";

interface GameSelectProps {
  onSelectGame: (game: GameType) => void;
}

const GAMES: { type: GameType; emoji: string; title: string; desc: string; gradient: string }[] = [
  {
    type: "tictactoe",
    emoji: "❌",
    title: "Tic-Tac-Toe",
    desc: "The classic game of X's and O's with online & AI modes",
    gradient: "from-indigo-600 to-indigo-800",
  },
  {
    type: "snake",
    emoji: "🐍",
    title: "Snake",
    desc: "Classic arcade action. Grow long, don't hit yourself!",
    gradient: "from-emerald-600 to-emerald-800",
  },
  {
    type: "pacman",
    emoji: "🟡",
    title: "Pac-Man",
    desc: "Eat the dots, avoid the ghosts. Can you clear the maze?",
    gradient: "from-yellow-600 to-orange-600",
  },
  {
    type: "uno",
    emoji: "🃏",
    title: "UNO",
    desc: "Race to empty your hand! Play cards, call UNO, and outsmart your opponents.",
    gradient: "from-red-600 to-orange-500",
  },
  {
    type: "2048",
    emoji: "🔢",
    title: "2048 Duel",
    desc: "Race to build the 2048 tile! Play online or vs AI.",
    gradient: "from-amber-500 to-orange-600",
  },
];

export default function GameSelect({ onSelectGame }: GameSelectProps) {
  return (
    <div className="flex flex-col items-center gap-8 w-full animate-fade-in">
      <div className="text-center">
        <div className="inline-block p-4 rounded-3xl bg-slate-800 border border-slate-700 shadow-2xl mb-4">
          <span className="text-4xl">🕹️</span>
        </div>
        <h1 className="text-4xl font-black tracking-tight text-white mb-2">
          Select Your Arcade Adventure
        </h1>
        <p className="text-slate-400 text-sm font-medium">Choose a universe and dive into the action!</p>
      </div>

      <div className="grid grid-cols-1 gap-4 w-full">
        {GAMES.map((game) => (
          <button
            key={game.type}
            onClick={() => onSelectGame(game.type)}
            className={`group relative overflow-hidden flex items-center gap-5 p-5 rounded-3xl bg-gradient-to-br ${game.gradient} hover:scale-[1.02] transition-all duration-300 shadow-xl border border-white/10 text-left`}
          >
            <div className="text-4xl drop-shadow-lg group-hover:scale-110 transition-transform duration-300">
              {game.emoji}
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">{game.title}</h3>
              <p className="text-white/70 text-xs font-medium mt-1 leading-relaxed">
                {game.desc}
              </p>
            </div>
            
            {/* Glossy overlay */}
            <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </div>
    </div>
  );
}
