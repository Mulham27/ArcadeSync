import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, Copy, Loader2 } from "@/lib/icons";

import { useSocket } from "@/hooks/useSocket";
import { useLocalGame } from "./features/tictactoe/hooks/useLocalGame";
import { useAIGame } from "./features/tictactoe/hooks/useAIGame";
import type { Player, TicTacToeGameState } from "./features/tictactoe/types";
import type { AppPhase, GameMode, AIDifficulty, GameType } from "./types/game";

import GameSelect from "./features/lobby/components/GameSelect";
import ModeSelect from "./features/lobby/components/ModeSelect";
import DifficultySelect from "./features/lobby/components/DifficultySelect";
import Lobby from "./features/lobby/components/Lobby";
import Board from "./features/tictactoe/components/Board";
import SymbolSelect from "./features/tictactoe/components/SymbolSelect";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

// New game components
import SnakeGame from "./features/snake/components/SnakeGame";
import PacmanGame from "./features/pacman/components/PacmanGame";
import UnoGame from "./features/uno/components/UnoGame";
import Game2048 from "./features/game2048/components/Game2048";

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
      const id = Math.random().toString(36).substring(2, 8).toUpperCase();
      setRoomId(id);
      setPhase("playing");
    } else {
      socket.emit("create_room", { symbol: preferredSymbol });
    }
  };
  const handleJoinRoom = (id: string) => {
    if (gameType === "2048") {
      setRoomId(id);
      setPhase("playing");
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

  const containerVariants = {
    initial: { opacity: 0, scale: 0.95, y: 20 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 1.05, y: -20 },
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-start pt-12 md:pt-20 p-4 relative overflow-hidden">
      {/* Premium Background Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-primary/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-arcade-purple/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={phase}
          variants={containerVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full"
          style={{ maxWidth: (phase === "playing" || phase === "over") ? "1000px" : (phase === "game_select" ? "1200px" : "440px") }}
        >
          {phase === "game_select" ? (
            <div className="relative w-full">
              <GameSelect onSelectGame={handleSelectGame} />
            </div>
          ) : (
            <Card className="glass-card overflow-hidden border-white/5 w-full">
              <CardContent className="p-0 relative">
                {/* Conditional Back Button */}
                {(phase !== "playing" || gameType === "tictactoe") && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleBack}
                    className="absolute top-6 left-6 text-muted-foreground hover:text-white transition-colors z-20"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                  </Button>
                )}

                <div className="p-8">
                  {phase === "mode_select" && <ModeSelect onSelectMode={handleSelectMode} gameType={gameType} />}
                  {phase === "difficulty_select" && <DifficultySelect onSelectDifficulty={handleSelectDifficulty} onBack={handleBack} />}
                  {phase === "symbol_select" && <SymbolSelect onSelectSymbol={handleSelectSymbol} onBack={handleBack} />}
                  
                  {phase === "lobby" && <Lobby onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} error={error} />}
                  
                  {phase === "waiting" && (
                    <div className="flex flex-col items-center gap-8 py-12 text-center animate-fade-in">
                      <div className="relative">
                        <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse" />
                        <Loader2 className="h-16 w-16 text-primary animate-spin relative" />
                      </div>
                      <div className="space-y-2">
                        <h2 className="text-3xl font-black text-white tracking-tight">Room: {roomId}</h2>
                        <p className="text-muted-foreground font-medium">Waiting for an opponent…</p>
                      </div>
                      <div className="flex flex-col gap-3 w-full">
                        <Button
                          variant="secondary"
                          onClick={() => navigator.clipboard.writeText(roomId)}
                          className="w-full gap-2 font-bold py-6 group"
                        >
                          <Copy className="h-4 w-4 transition-transform group-active:scale-90" />
                          Copy Room ID
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={handleBack}
                          className="w-full text-muted-foreground hover:text-white"
                        >
                          Cancel Matchmaking
                        </Button>
                      </div>
                    </div>
                  )}

                  {(phase === "playing" || phase === "over") && renderGame()}
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Premium Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        className="relative z-10 mt-12 flex flex-col items-center gap-2"
      >
        <div className="h-px w-12 bg-white/20" />
        <p className="text-slate-400 text-[10px] font-black tracking-[0.2em] uppercase">
          ArcadeSync Premium · {gameType}
        </p>
      </motion.div>
    </div>
  );
}

