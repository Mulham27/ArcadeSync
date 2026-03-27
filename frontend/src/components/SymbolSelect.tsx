// SymbolSelect.tsx
// Lets player choose to be X or O.
// X always goes first in Tic-Tac-Toe.

import type { Player } from "../types/game";

interface SymbolSelectProps {
  onSelectSymbol: (symbol: Player) => void;
  onBack: () => void;
}

const SYMBOLS: {
  symbol: Player;
  title: string;
  subtitle: string;
  color: string;
  ring: string;
}[] = [
  {
    symbol: "X",
    title: "Play as X",
    subtitle: "You make the first move",
    color: "bg-rose-500/20 hover:bg-rose-500/30 border-rose-500/40 text-rose-400",
    ring: "focus-visible:ring-rose-400",
  },
  {
    symbol: "O",
    title: "Play as O",
    subtitle: "You make the second move",
    color: "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/40 text-emerald-400",
    ring: "focus-visible:ring-emerald-400",
  },
];

export default function SymbolSelect({ onSelectSymbol, onBack }: SymbolSelectProps) {
  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-sm animate-fade-in text-center">
      {/* Header */}
      <div>
        <div className="text-5xl mb-3 flex justify-center gap-4">
          <span className="text-rose-400 font-black">X</span>
          <span className="text-slate-600">or</span>
          <span className="text-emerald-400 font-black">O</span>
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-white font-serif">Choose Your Avatar</h2>
        <p className="mt-2 text-slate-400 text-sm font-medium">In Tic-Tac-Toe, X always goes first!</p>
      </div>

      {/* Choice cards */}
      <div className="flex flex-col gap-4 w-full">
        {SYMBOLS.map(({ symbol, title, subtitle, color, ring }) => (
          <button
            key={symbol}
            id={`btn-select-symbol-${symbol}`}
            onClick={() => onSelectSymbol(symbol)}
            className={`group w-full flex items-center justify-between gap-4 px-6 py-5 rounded-3xl border-2 font-semibold active:scale-[0.98] transition-all outline-none ${color} ${ring} focus-visible:ring-4 text-left shadow-lg`}
          >
            <div>
              <div className="font-black text-xl tracking-tight">{title}</div>
              <div className="text-sm font-medium opacity-80 mt-1">{subtitle}</div>
            </div>
            <span className={`text-4xl font-black transition-transform group-hover:scale-125 ${symbol === "X" ? "text-rose-400" : "text-emerald-400"}`}>
              {symbol}
            </span>
          </button>
        ))}
      </div>

      {/* Back */}
      <button
        id="btn-back-from-symbol-select"
        onClick={onBack}
        className="w-full py-4 rounded-2xl font-bold bg-slate-800/80 hover:bg-slate-700/80 active:scale-95 transition-all text-slate-400 text-sm border border-slate-700/50 hover:text-slate-200"
      >
        ← Back
      </button>
    </div>
  );
}
