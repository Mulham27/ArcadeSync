// DifficultySelect.tsx
// Shown after the user picks AI mode — choose Easy / Medium / Hard

import type { AIDifficulty } from "../types/game";

interface DifficultySelectProps {
  onSelectDifficulty: (difficulty: AIDifficulty) => void;
  onBack: () => void;
}

const DIFFICULTIES: {
  difficulty: AIDifficulty;
  emoji: string;
  title: string;
  subtitle: string;
  color: string;
  ring: string;
}[] = [
  {
    difficulty: "easy",
    emoji: "🎲",
    title: "Easy",
    subtitle: "AI plays randomly — perfect for beginners",
    color: "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/40 text-emerald-300",
    ring: "focus-visible:ring-emerald-400",
  },
  {
    difficulty: "medium",
    emoji: "⚡",
    title: "Medium",
    subtitle: "AI occasionally blocks & strikes — a fair challenge",
    color: "bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/40 text-amber-300",
    ring: "focus-visible:ring-amber-400",
  },
  {
    difficulty: "hard",
    emoji: "🧠",
    title: "Hard (Impossible)",
    subtitle: "Perfect Minimax AI — it will never lose",
    color: "bg-rose-500/20 hover:bg-rose-500/30 border-rose-500/40 text-rose-300",
    ring: "focus-visible:ring-rose-400",
  },
];

export default function DifficultySelect({ onSelectDifficulty, onBack }: DifficultySelectProps) {
  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-sm animate-fade-in">

      {/* Header */}
      <div className="text-center">
        <div className="text-5xl mb-3">🤖</div>
        <h2 className="text-3xl font-extrabold tracking-tight text-white">Select AI Intelligence</h2>
        <p className="mt-2 text-slate-400 text-sm font-medium">Configure your robotic opponent's skill level</p>
      </div>

      {/* Difficulty cards */}
      <div className="flex flex-col gap-3 w-full">
        {DIFFICULTIES.map(({ difficulty, emoji, title, subtitle, color, ring }) => (
          <button
            key={difficulty}
            id={`btn-difficulty-${difficulty}`}
            onClick={() => onSelectDifficulty(difficulty)}
            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl border font-semibold active:scale-95 transition-all outline-none ${color} ${ring} focus-visible:ring-2 text-left`}
          >
            <span className="text-3xl shrink-0">{emoji}</span>
            <div>
              <div className="font-bold text-base">{title}</div>
              <div className="text-xs font-normal opacity-75 mt-0.5">{subtitle}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Back */}
      <button
        id="btn-back-to-mode-select"
        onClick={onBack}
        className="w-full py-3 rounded-xl font-semibold bg-slate-700/60 hover:bg-slate-700 active:scale-95 transition-all text-slate-300 text-sm border border-slate-600/40"
      >
        ← Back to Modes
      </button>
    </div>
  );
}
