// Square.tsx
// A single cell in the Tic-Tac-Toe grid

interface SquareProps {
  value: string;       // "" | "X" | "O"
  index: number;
  onClick: (index: number) => void;
  disabled: boolean;   // true when it's not this player's turn or game over
  isWinner: boolean;   // highlight if this cell is part of the winning line
}

export default function Square({ value, index, onClick, disabled, isWinner }: SquareProps) {
  const isEmpty = value === "";

  const baseClasses =
    "relative flex items-center justify-center w-full aspect-square rounded-2xl text-5xl font-extrabold transition-all duration-200 select-none outline-none focus-visible:ring-2 focus-visible:ring-indigo-400";

  const bgClasses = isWinner
    ? "bg-indigo-500/30 ring-2 ring-indigo-400 shadow-lg shadow-indigo-500/30"
    : "bg-slate-800/60 hover:bg-slate-700/80";

  const cursorClasses =
    !disabled && isEmpty ? "cursor-pointer active:scale-95" : "cursor-default";

  const colorClasses =
    value === "X"
      ? "text-rose-400 animate-pop"
      : value === "O"
      ? "text-emerald-400 animate-pop"
      : "text-transparent";

  return (
    <button
      id={`square-${index}`}
      className={`${baseClasses} ${bgClasses} ${cursorClasses}`}
      onClick={() => !disabled && isEmpty && onClick(index)}
      disabled={disabled && !isEmpty}
      aria-label={`Square ${index + 1}: ${value || "empty"}`}
    >
      <span className={`${colorClasses} drop-shadow-md`}>{value || "·"}</span>
    </button>
  );
}
