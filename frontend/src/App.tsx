import { useEffect, useState } from "react";
import { useSocket } from "./hooks/useSocket";
import { useLocalGame } from "./hooks/useLocalGame";
import { useAIGame } from "./hooks/useAIGame";
import type { TicTacToeGameState, Player, AppPhase, GameMode, AIDifficulty, GameType } from "./types/game";

import GameSelect from "./components/GameSelect";
import ModeSelect from "./components/ModeSelect";
import DifficultySelect from "./components/DifficultySelect";
import Lobby from "./components/Lobby";
import Board from "./components/Board";
import SymbolSelect from "./components/SymbolSelect";

// New game components
import SnakeGame from "./games/snake/SnakeGame";
import PacmanGame from "./games/pacman/PacmanGame";
import UnoGame from "./games/uno/UnoGame";
import Game2048 from "./games/game2048/Game2048";

// ── Helper: convert local/AI state to the shared TicTacToeGameState shape ──────────────
function toGameState(
  board: string[],
  currentPlayer: Player,
  winner: string | null,
  gameOver: boolean,
  scores: { X: number; O: number; draws: number }
): TicTacToeGameState {
  return { board, currentPlayer, players: [], winner, gameOver, scores };
}

export default function App() {
  const socket = useSocket();

  // ── Global state ──────────────────────────────
  const [phase, setPhase]           = useState<AppPhase>("game_select");
  const [gameType, setGameType]     = useState<GameType>("tictactoe");
  const [mode, setMode]             = useState<GameMode>("local");
  const [difficulty, setDifficulty] = useState<AIDifficulty>("medium");

  // ── Online-only state ─────────────────────────
  const [roomId, setRoomId]           = useState<string>("");
  const [mySymbol, setMySymbol]       = useState<Player | null>(null);
  const [preferredSymbol, setPreferredSymbol] = useState<Player>("X");
  const [gameState, setGameState]     = useState<TicTacToeGameState | null>(null);
  const [error, setError]         = useState<string | null>(null);

  // ── Offline hooks (TTT only) ───────────────────
  const localTTT = useLocalGame();
  const aiTTT    = useAIGame(difficulty, preferredSymbol);

  // ── Socket event listeners (online mode only) ─────────────────────────────
  useEffect(() => {
    socket.on("room_created", ({ roomId, symbol }: { roomId: string; symbol: Player }) => {
      setRoomId(roomId);
      setMySymbol(symbol);
      setPhase("waiting");
      setError(null);
    });

    socket.on("room_joined", ({ roomId, symbol }: { roomId: string; symbol: Player }) => {
      setRoomId(roomId);
      setMySymbol(symbol);
      setError(null);
    });

    socket.on("game_start", ({ gameState }: { gameState: TicTacToeGameState }) => {
      setGameState(gameState);
      setPhase("playing");
    });

    socket.on("move_made", ({ board }: { board: string[] }) => {
      setGameState((prev: TicTacToeGameState | null) => prev ? { ...prev, board } : prev);
    });

    socket.on("turn_changed", ({ currentPlayer }: { currentPlayer: Player }) => {
      setGameState((prev: TicTacToeGameState | null) => prev ? { ...prev, currentPlayer } : prev);
    });

    socket.on("game_over", ({ winner, board, scores }: { winner: string; board: string[]; scores: { X: number; O: number; draws: number } }) => {
      setGameState((prev: TicTacToeGameState | null) => prev ? { ...prev, winner, board, gameOver: true, scores } : prev);
      setPhase("over");
    });

    socket.on("player_left", ({ message }: { message: string }) => {
      setError(message);
      setPhase("lobby");
      setGameState(null);
      setRoomId("");
      setMySymbol(null);
    });

    socket.on("error", ({ message }: { message: string }) => {
      setError(message);
    });

    return () => {
      socket.off("room_created");
      socket.off("room_joined");
      socket.off("game_start");
      socket.off("move_made");
      socket.off("turn_changed");
      socket.off("game_over");
      socket.off("player_left");
      socket.off("error");
    };
  }, [socket]);

  // ── Navigation Handlers ───────────────────────
  const handleSelectGame = (type: GameType) => {
    setGameType(type);
    setPhase("mode_select");
  };

  const handleSelectMode = (selectedMode: GameMode) => {
    setMode(selectedMode);
    if (selectedMode === "ai") {
      setPhase("difficulty_select");
    } else if (selectedMode === "online" && gameType === "2048") {
      // 2048 online needs a room lobby (but no symbol select)
      setPhase("lobby");
    } else if (gameType === "tictactoe") {
      setPhase("symbol_select");
    } else {
      setPhase("playing");
    }
  };

  const handleSelectDifficulty = (d: AIDifficulty) => {
    setDifficulty(d);
    if (gameType === "tictactoe") {
      setPhase("symbol_select");
    } else {
      setPhase("playing");
    }
  };

  const handleSelectSymbol = (symbol: Player) => {
    setPreferredSymbol(symbol);
    if (mode === "online") {
      setPhase("lobby");
    } else {
      setPhase("playing");
      if (mode === "local") localTTT.restartGame();
      else aiTTT.restartGame();
    }
  };

  const handleBack = () => {
    if (phase === "mode_select") setPhase("game_select");
    else if (phase === "difficulty_select") setPhase("mode_select");
    else if (phase === "symbol_select") {
      if (mode === "ai") setPhase("difficulty_select");
      else setPhase("mode_select");
    }
    else if (phase === "lobby" || phase === "waiting" || phase === "playing" || phase === "over") {
      setPhase("game_select");
      if (mode === "online") {
        socket.disconnect();
        socket.connect();
        setRoomId("");
        setGameState(null);
      }
    }
    setError(null);
  };

  // ── Online Handlers ───────────────────────────
  const handleCreateRoom = () => {
    if (gameType === "2048") {
      // For 2048, generate a room ID client-side; Game2048 component handles socket join
      const id = Math.random().toString(36).substring(2, 8).toUpperCase();
      setRoomId(id);
      setPhase("playing"); // Game2048 shows its own waiting overlay
    } else {
      socket.emit("create_room", { symbol: preferredSymbol });
    }
  };
  const handleJoinRoom = (id: string) => {
    if (gameType === "2048") {
      setRoomId(id);
      setPhase("playing"); // Game2048 shows its own waiting overlay
    } else {
      socket.emit("join_room", { roomId: id });
    }
  };
  const handleOnlineMove = (index: number) => socket.emit("make_move", { roomId, index });

  // ── Render Helpers ────────────────────────────
  const renderGame = () => {
    if (gameType === "tictactoe") {
      if (mode === "online" && gameState) {
        return (
          <Board
            gameState={gameState}
            mySymbol={mySymbol}
            onMove={handleOnlineMove}
            onRestart={() => socket.emit("restart_game", { roomId })}
            onLeave={handleBack}
            nameX={mySymbol === "X" ? "You" : "Opponent"}
            nameO={mySymbol === "O" ? "You" : "Opponent"}
          />
        );
      }
      if (mode === "local") {
        return (
          <Board
            gameState={toGameState(localTTT.state.board, localTTT.state.currentPlayer, localTTT.state.winner, localTTT.state.gameOver, localTTT.state.scores)}
            mySymbol={null}
            onMove={localTTT.makeMove}
            onRestart={localTTT.restartGame}
            onLeave={handleBack}
            nameX="P1" nameO="P2"
          />
        );
      }
      return (
        <Board
          gameState={toGameState(aiTTT.state.board, aiTTT.state.currentPlayer, aiTTT.state.winner, aiTTT.state.gameOver, aiTTT.state.scores)}
          mySymbol={preferredSymbol}
          onMove={aiTTT.makeMove}
          onRestart={aiTTT.restartGame}
          onLeave={handleBack}
          isAIThinking={aiTTT.state.isAIThinking}
          nameX={preferredSymbol === "X" ? "You" : "AI"}
          nameO={preferredSymbol === "O" ? "You" : "AI"}
        />
      );
    }

    if (gameType === "snake") {
      return <SnakeGame mode={mode} difficulty={difficulty} onLeave={handleBack} />;
    }

    if (gameType === "pacman") {
      return <PacmanGame mode={mode} difficulty={difficulty} onLeave={handleBack} />;
    }

    if (gameType === "uno") {
      return <UnoGame mode={mode} difficulty={difficulty} onLeave={handleBack} />;
    }

    if (gameType === "2048") {
      return (
        <Game2048
          socket={socket}
          roomId={roomId}
          playerId={socket.id || "player"}
          mode={mode}
          aiDifficulty={difficulty}
          onLeave={handleBack}
        />
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      {/* Background glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse-slow" />
      </div>

      <div className={`relative z-10 w-full ${phase === "playing" || phase === "over" ? "max-w-4xl" : "max-w-sm"} bg-slate-900/60 backdrop-blur-2xl border border-slate-700/50 rounded-[2.5rem] p-8 shadow-2xl transition-all duration-500`}>
        
        {phase !== "game_select" && (phase !== "playing" || gameType === "tictactoe") && (
          <button onClick={handleBack} className="absolute top-8 left-8 text-slate-500 hover:text-white transition-colors flex items-center gap-1 text-sm font-bold opacity-60 hover:opacity-100">
            ← Back
          </button>
        )}

        {phase === "game_select" && <GameSelect onSelectGame={handleSelectGame} />}
        {phase === "mode_select" && <ModeSelect onSelectMode={handleSelectMode} gameType={gameType} />}
        {phase === "difficulty_select" && <DifficultySelect onSelectDifficulty={handleSelectDifficulty} onBack={handleBack} />}
        {phase === "symbol_select" && <SymbolSelect onSelectSymbol={handleSelectSymbol} onBack={handleBack} />}
        
        {phase === "lobby" && <Lobby onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} error={error} />}
        
        {phase === "waiting" && (
          <div className="flex flex-col items-center gap-6 text-center">
            <div className="text-5xl animate-bounce">⏳</div>
            <h2 className="text-2xl font-black text-white">Room: {roomId}</h2>
            <p className="text-slate-400 text-sm">Waiting for an opponent…</p>
            <button onClick={() => navigator.clipboard.writeText(roomId)} className="text-xs text-indigo-400 font-bold hover:underline">Click to Copy ID</button>
            <button onClick={handleBack} className="w-full py-3 rounded-2xl bg-slate-800 text-slate-300 font-bold hover:bg-slate-700 transition-all">Cancel</button>
          </div>
        )}

        {(phase === "playing" || phase === "over") && renderGame()}
      </div>

      <p className="relative z-10 mt-8 text-slate-600 text-xs font-bold tracking-widest uppercase opacity-40 text-center">
        ArcadeSync Premium · {gameType}
      </p>
    </div>
  );
}
