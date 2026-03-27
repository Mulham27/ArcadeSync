// Board.tsx
// Renders the 3×3 grid and the status bar (whose turn / result)

import Square from "./Square";
import type { TicTacToeGameState, Player } from "../types/game";

// These are the 8 possible winning combinations (indices on the board array)
const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
  [0, 4, 8], [2, 4, 6],             // diagonals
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

export default function Board({ gameState, mySymbol, onMove, onRestart, onLeave, isAIThinking, nameX = "Player X", nameO = "Player O" }: BoardProps) {
  const { board, currentPlayer, winner, gameOver } = gameState;

  // In online mode mySymbol is set; in local/AI modes it may be null or "X"
  const isMyTurn = mySymbol
    ? mySymbol === currentPlayer && !gameOver && !isAIThinking
    : !gameOver && !isAIThinking; // local mode: the current player can always move

  const winningIndices = gameOver && winner && winner !== "draw" ? getWinningIndices(board) : [];

  // ── Status message ──────────────────────────
  let statusText = "";
  let statusColor = "text-slate-300";

  if (isAIThinking && !gameOver) {
    statusText = "🤖 AI is thinking…";
    statusColor = "text-purple-400";
  } else if (gameOver) {
    if (winner === "draw") {
      statusText = "🤝 It's a Draw!";
      statusColor = "text-yellow-400";
    } else if (mySymbol && winner === mySymbol) {
      statusText = "🎉 You Win!";
      statusColor = "text-emerald-400";
    } else {
      // Local mode or opponent win in Online/AI mode
      statusText = `🏆 ${winner === "X" ? nameX : nameO} Wins!`;
      statusColor = (!mySymbol || winner === mySymbol) ? "text-emerald-400" : "text-rose-400";
    }
  } else if (!mySymbol) {
    // Local multiplayer: show whose turn
    statusText = `✨ ${currentPlayer === "X" ? nameX : nameO}'s turn`;
    statusColor = currentPlayer === "X" ? "text-rose-300" : "text-emerald-300";
  } else if (isMyTurn) {
    statusText = "✨ Your turn";
    statusColor = "text-indigo-300";
  } else {
    statusText = `⏳ ${currentPlayer === "X" ? nameX : nameO}'s turn…`;
    statusColor = "text-slate-400";
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-sm animate-fade-in">

      {/* Player badge – only shown in online/AI mode */}
      {mySymbol && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400 font-medium">You are</span>
          <span
            className={`text-2xl font-extrabold px-4 py-1 rounded-full border ${
              mySymbol === "X"
                ? "text-rose-400 border-rose-500/40 bg-rose-500/10"
                : "text-emerald-400 border-emerald-500/40 bg-emerald-500/10"
            }`}
          >
            {mySymbol}
          </span>
        </div>
      )}

      {/* Status */}
      <p className={`text-xl font-semibold tracking-wide ${statusColor} transition-colors duration-300`}>
        {statusText}
      </p>

      {/* Scores */}
      <div className="flex justify-between w-full px-4 py-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-tighter font-bold">{nameX}</span>
          <span className="text-xs font-black text-rose-400/60">(X)</span>
          <span className="text-2xl font-black text-rose-400">{gameState.scores.X}</span>
        </div>
        <div className="w-px bg-slate-700/50 self-stretch" />
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-tighter font-bold">Draws</span>
          <span className="text-sm font-bold text-slate-600 self-center">VS</span>
          <span className="text-2xl font-black text-indigo-400">{gameState.scores.draws}</span>
        </div>
        <div className="w-px bg-slate-700/50 self-stretch" />
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-tighter font-bold">{nameO}</span>
          <span className="text-xs font-black text-emerald-400/60">(O)</span>
          <span className="text-2xl font-black text-emerald-400">{gameState.scores.O}</span>
        </div>
      </div>

      {/* 3×3 grid */}
      <div className="grid grid-cols-3 gap-3 w-full">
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

      {/* Turn indicator dots */}
      <div className="flex gap-2 items-center">
        <span className={`h-2.5 w-2.5 rounded-full transition-all ${currentPlayer === "X" && !gameOver ? "bg-rose-400 scale-125" : "bg-slate-700"}`} />
        <span className="text-xs text-slate-500 font-medium">vs</span>
        <span className={`h-2.5 w-2.5 rounded-full transition-all ${currentPlayer === "O" && !gameOver ? "bg-emerald-400 scale-125" : "bg-slate-700"}`} />
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 w-full mt-2">
        {gameOver && (
          <button
            id="btn-restart"
            onClick={onRestart}
            className="flex-1 py-3 rounded-xl font-semibold bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition-all text-white shadow-lg shadow-indigo-600/30"
          >
            🔄 Play Again
          </button>
        )}
        <button
          id="btn-leave"
          onClick={onLeave}
          className="flex-1 py-3 rounded-xl font-semibold bg-slate-700 hover:bg-slate-600 active:scale-95 transition-all text-slate-200"
        >
          🚪 Leave
        </button>
      </div>
    </div>
  );
}
