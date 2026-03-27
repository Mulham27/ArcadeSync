// ModeSelect.tsx
// Landing screen – choose Online Multiplayer, Local Multiplayer, or AI

import type { GameMode, GameType } from "../types/game";

interface ModeSelectProps {
  onSelectMode: (mode: GameMode) => void;
  gameType: GameType;
}

const MODES: { mode: GameMode; emoji: string; title: string; desc: string; gradient: string; shadow: string }[] = [
  {
    mode: "online",
    emoji: "🌐",
    title: "Online Multiplayer",
    desc: "Play with a friend over the internet in real-time",
    gradient: "from-indigo-600 to-purple-600",
    shadow: "shadow-indigo-600/30",
  },
  {
    mode: "local",
    emoji: "👥",
    title: "Local Multiplayer",
    desc: "Take turns with a friend on the same device",
    gradient: "from-emerald-600 to-teal-600",
    shadow: "shadow-emerald-600/30",
  },
  {
    mode: "ai",
    emoji: "🤖",
    title: "Play vs AI",
    desc: "Challenge the computer — pick your difficulty",
    gradient: "from-rose-600 to-orange-500",
    shadow: "shadow-rose-600/30",
  },
];

export default function ModeSelect({ onSelectMode, gameType }: ModeSelectProps) {
  // Filter modes based on game type (e.g., hide Local for Pac-Man)
  const availableModes = MODES.filter(m => {
    if (gameType === "pacman" && m.mode === "local") return false;
    return true;
  });

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-sm animate-fade-in">

      {/* Hero */}
      <div className="flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-2xl shadow-indigo-500/40 text-5xl">
        ⚡
      </div>

      <div className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-rose-400 bg-clip-text text-transparent">
          ArcadeSync Nexus
        </h1>
        <p className="mt-2 text-slate-400 text-sm font-medium">Select your battle mode to begin</p>
      </div>

      {/* Mode cards */}
      <div className="flex flex-col gap-3 w-full">
        {availableModes.map(({ mode, emoji, title, desc, gradient, shadow }) => (
          <button
            key={mode}
            id={`btn-mode-${mode}`}
            onClick={() => onSelectMode(mode)}
            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-semibold bg-gradient-to-r ${gradient} hover:opacity-90 active:scale-95 transition-all shadow-xl ${shadow} text-white text-left`}
          >
            <span className="text-3xl shrink-0">{emoji}</span>
            <div>
              <div className="font-bold text-base">{title}</div>
              <div className="text-xs font-normal opacity-80 mt-0.5">{desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
