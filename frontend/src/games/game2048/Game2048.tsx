import React, { useEffect, useReducer, useCallback, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { createBoard, applyMove, hasWon, hasLost, aiPickDirection } from "./game2048Logic";
import type { Board, Direction } from "./game2048Logic";
import type { GameMode, AIDifficulty } from "../../types/game";

// ─── Tile palette ──────────────────────────────────────────────────────────

const TILE_PALETTE: Record<number, { bg: string; color: string }> = {
  0:    { bg: "#1e293b",   color: "transparent" },
  2:    { bg: "#eee4da",   color: "#776e65" },
  4:    { bg: "#ede0c8",   color: "#776e65" },
  8:    { bg: "#f2b179",   color: "#f9f6f2" },
  16:   { bg: "#f59563",   color: "#f9f6f2" },
  32:   { bg: "#f67c5f",   color: "#f9f6f2" },
  64:   { bg: "#f65e3b",   color: "#f9f6f2" },
  128:  { bg: "#edcf72",   color: "#f9f6f2" },
  256:  { bg: "#edcc61",   color: "#f9f6f2" },
  512:  { bg: "#edc850",   color: "#f9f6f2" },
  1024: { bg: "#edc53f",   color: "#f9f6f2" },
  2048: { bg: "#edc22e",   color: "#f9f6f2" },
};

function tileColors(val: number) {
  return TILE_PALETTE[val] ?? { bg: "#3c3a32", color: "#f9f6f2" };
}

function tileFontSize(val: number): string {
  if (val >= 1024) return "1.1rem";
  if (val >= 128)  return "1.4rem";
  return "1.8rem";
}

// ─── Types ─────────────────────────────────────────────────────────────────

interface PlayerInfo {
  socketId: string;
  id: string;
  score: number;
  isAI: boolean;
}

interface OnlineState {
  boards: Record<string, Board>;
  players: PlayerInfo[];
  status: "waiting" | "countdown" | "playing" | "finished";
  countdown: number | null;
  winner: string | null;
  endReason: string | null;
  lastMover: string | null;
}

type OnlineAction =
  | { type: "JOINED" }
  | { type: "PLAYER_UPDATE"; players: PlayerInfo[] }
  | { type: "COUNTDOWN"; count: number }
  | { type: "START"; boards: Record<string, Board>; players: PlayerInfo[] }
  | { type: "BOARD_UPDATE"; boards: Record<string, Board>; players: PlayerInfo[]; movedBy: string }
  | { type: "GAME_OVER"; winner: string; reason: string; players: PlayerInfo[]; boards: Record<string, Board> };

const initialOnlineState: OnlineState = {
  boards: {},
  players: [],
  status: "waiting",
  countdown: null,
  winner: null,
  endReason: null,
  lastMover: null,
};

function onlineReducer(state: OnlineState, action: OnlineAction): OnlineState {
  switch (action.type) {
    case "JOINED":       return { ...state };
    case "PLAYER_UPDATE":return { ...state, players: action.players };
    case "COUNTDOWN":    return { ...state, status: "countdown", countdown: action.count };
    case "START":        return { ...state, status: "playing", boards: action.boards, players: action.players, countdown: null };
    case "BOARD_UPDATE": return { ...state, boards: action.boards, players: action.players, lastMover: action.movedBy };
    case "GAME_OVER":    return { ...state, status: "finished", winner: action.winner, endReason: action.reason, players: action.players, boards: action.boards };
    default:             return state;
  }
}

// ─── Props ─────────────────────────────────────────────────────────────────

interface Game2048Props {
  socket: Socket;
  roomId: string;
  playerId: string;
  mode: GameMode;
  aiDifficulty?: AIDifficulty;
  onLeave: () => void;
}

// ─── Main Component ────────────────────────────────────────────────────────

const AI_INTERVAL_MS: Record<AIDifficulty, number> = { easy: 2000, medium: 800, hard: 350 };

export default function Game2048({ socket, roomId, playerId, mode, aiDifficulty = "medium", onLeave }: Game2048Props) {
  // Online state (socket-driven)
  const [online, dispatch] = useReducer(onlineReducer, initialOnlineState);

  // Offline state (local / ai)
  const [boards, setBoards]     = useState<{ p1: Board | null; p2: Board | null }>({ p1: null, p2: null });
  const [score, setScore]       = useState(0);
  const [aiScore, setAiScore]   = useState(0);
  const [status, setStatus]     = useState<"playing" | "p1_won" | "p2_won" | "p1_lost" | "p2_lost">("playing");

  const moveCooldown = useRef<{ p1: boolean; p2: boolean }>({ p1: false, p2: false });
  const moveCooldownOnline = useRef(false);
  const touchOrigin  = useRef<{ x: number; y: number } | null>(null);
  const aiLoopRef    = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Init ──
  useEffect(() => {
    if (mode === "local" || mode === "ai") {
      setBoards({ p1: createBoard(), p2: createBoard() });
      setScore(0);
      setAiScore(0);
      setStatus("playing");
    }
  }, [mode]);

  // ── AI loop (offline ai mode) ──
  useEffect(() => {
    if (mode !== "ai") return;
    if (status !== "playing") {
      if (aiLoopRef.current) clearInterval(aiLoopRef.current);
      return;
    }

    aiLoopRef.current = setInterval(() => {
      setBoards(prev => {
        if (!prev.p2) return prev;
        const dir = aiPickDirection(prev.p2, aiDifficulty);
        const { board: next, score: gained, moved } = applyMove(prev.p2, dir);
        if (!moved) return prev;
        setAiScore(s => s + gained);
        if (hasWon(next)) setStatus("p2_won");
        else if (hasLost(next)) setStatus("p1_won"); // AI lost so p1 won
        return { ...prev, p2: next };
      });
    }, AI_INTERVAL_MS[aiDifficulty]);

    return () => { if (aiLoopRef.current) clearInterval(aiLoopRef.current); };
  }, [mode, aiDifficulty, status]);

  // ── Socket (online mode) ──
  useEffect(() => {
    if (mode !== "online") return;

    socket.emit("2048:join", { roomId, playerId });

    const onJoined      = () => dispatch({ type: "JOINED" });
    const onPlayerUpdate= (d: { players: PlayerInfo[] }) => dispatch({ type: "PLAYER_UPDATE", players: d.players });
    const onCountdown   = (d: { count: number }) => dispatch({ type: "COUNTDOWN", count: d.count });
    const onStart       = (d: { boards: Record<string, Board>; players: PlayerInfo[] }) => dispatch({ type: "START", boards: d.boards, players: d.players });
    const onBoardUpdate = (d: { boards: Record<string, Board>; players: PlayerInfo[]; movedBy: string }) => dispatch({ type: "BOARD_UPDATE", boards: d.boards, players: d.players, movedBy: d.movedBy });
    const onGameOver    = (d: { winner: string; reason: string; players: PlayerInfo[]; boards: Record<string, Board> }) => dispatch({ type: "GAME_OVER", winner: d.winner, reason: d.reason, players: d.players, boards: d.boards });

    socket.on("2048:joined",       onJoined);
    socket.on("2048:playerUpdate", onPlayerUpdate);
    socket.on("2048:countdown",    onCountdown);
    socket.on("2048:start",        onStart);
    socket.on("2048:boardUpdate",  onBoardUpdate);
    socket.on("2048:gameOver",     onGameOver);

    return () => {
      socket.off("2048:joined",       onJoined);
      socket.off("2048:playerUpdate", onPlayerUpdate);
      socket.off("2048:countdown",    onCountdown);
      socket.off("2048:start",        onStart);
      socket.off("2048:boardUpdate",  onBoardUpdate);
      socket.off("2048:gameOver",     onGameOver);
    };
  }, [socket, roomId, playerId, mode]);

  // ── Move (offline) ──
  const moveOffline = useCallback((playerKey: "p1" | "p2", dir: Direction) => {
    if (status !== "playing") return;
    if (moveCooldown.current[playerKey]) return;
    moveCooldown.current[playerKey] = true;
    setTimeout(() => { moveCooldown.current[playerKey] = false; }, 150);

    setBoards(prev => {
      const b = prev[playerKey];
      if (!b) return prev;
      const { board: next, score: gained, moved } = applyMove(b, dir);
      if (!moved) return prev;
      
      if (playerKey === "p1") setScore(s => s + gained);
      else setAiScore(s => s + gained);

      if (hasWon(next)) setStatus(playerKey === "p1" ? "p1_won" : "p2_won");
      else if (hasLost(next)) setStatus(playerKey === "p1" ? "p1_lost" : "p2_lost");
      
      return { ...prev, [playerKey]: next };
    });
  }, [status]);

  // ── Move (online) ──
  const moveOnline = useCallback((dir: Direction) => {
    if (online.status !== "playing") return;
    if (moveCooldownOnline.current) return;
    moveCooldownOnline.current = true;
    setTimeout(() => { moveCooldownOnline.current = false; }, 150);
    socket.emit("2048:move", { roomId, direction: dir });
  }, [online.status, socket, roomId]);

  // ── Keyboard ──
  const handleKey = useCallback((e: KeyboardEvent) => {
    const p1Dir = { w: "up", s: "down", a: "left", d: "right" }[e.key] as Direction | undefined;
    const p2Dir = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key] as Direction | undefined;
    
    if (mode === "online") {
        const dir = p1Dir || p2Dir;
        if (dir) {
            if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) e.preventDefault();
            moveOnline(dir);
        }
        return;
    }

    if (mode === "ai") {
        const dir = p1Dir || p2Dir;
        if (dir) {
            if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) e.preventDefault();
            moveOffline("p1", dir);
        }
        return;
    }

    if (mode === "local") {
        if (p1Dir) moveOffline("p1", p1Dir);
        if (p2Dir) {
           e.preventDefault();
           moveOffline("p2", p2Dir);
        }
    }
  }, [mode, moveOnline, moveOffline]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey, { passive: false });
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  // ── Touch / swipe ──
  function onTouchStart(e: React.TouchEvent) {
    touchOrigin.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (!touchOrigin.current) return;
    const dx = e.changedTouches[0].clientX - touchOrigin.current.x;
    const dy = e.changedTouches[0].clientY - touchOrigin.current.y;
    let dir: Direction | null = null;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) dir = dx > 0 ? "right" : "left";
    else if (Math.abs(dy) > 30) dir = dy > 0 ? "down" : "up";
    if (dir) {
        if (mode === "online") moveOnline(dir);
        else moveOffline("p1", dir);
    }
    touchOrigin.current = null;
  }

  // ── Restart (offline) ──
  function restart() {
    setBoards({ p1: createBoard(), p2: createBoard() });
    setScore(0);
    setAiScore(0);
    setStatus("playing");
  }

  // ── Render Helpers ──
  const isOnline = mode === "online";
  const myPlayer    = online.players.find(p => p.socketId === socket.id);
  const otherPlayer = online.players.find(p => p.socketId !== socket.id);

  const leftBoard = isOnline ? (socket.id ? online.boards[socket.id] : null) : boards.p1;
  const rightBoard = isOnline ? online.boards[otherPlayer?.socketId || "AI"] : boards.p2;

  let p1Win = false, p1Loss = false, p2Win = false, p2Loss = false;
  if (!isOnline) {
     if (status === "p1_won")  { p1Win = true; p2Loss = true; }
     if (status === "p2_lost") { p1Win = true; p2Loss = true; }
     if (status === "p2_won")  { p2Win = true; p1Loss = true; }
     if (status === "p1_lost") { p2Win = true; p1Loss = true; }
  }

  const renderBoard = (
    b: Board | null | undefined, 
    key: string, 
    title: string, 
    scoreValue: number, 
    controlsText: string,
    isWinner: boolean,
    isLoser: boolean,
    glow: boolean
  ) => (
    <div key={key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", width: "100%", alignItems: "center", padding: "0 4px" }}>
         <span style={{ fontSize: "0.85rem", color: "#94a3b8", fontWeight: 700 }}>{controlsText}</span>
         <ScoreCard label={title} score={scoreValue} glow={glow} />
      </div>
      <div style={S.boardWrap}>
        <div style={S.board}>
          {(b ?? blankBoard()).map((row, r) =>
            row.map((val, c) => <Tile key={`${r}-${c}`} val={val} />)
          )}
        </div>
        {isWinner && (
          <Overlay>
            <span style={S.overlayBig}>🏆</span>
            <p style={S.overlayMain}>Winner</p>
          </Overlay>
        )}
        {isLoser && (
          <Overlay>
            <span style={S.overlayBig}>💀</span>
            <p style={S.overlayMain}>Stuck</p>
          </Overlay>
        )}
      </div>
    </div>
  );

  return (
    <div style={S.root} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      
      {/* ── Main Layout (Flex Wrap for Side-by-Side or Stacked) ── */}
      <div style={{ ...S.title, marginBottom: 16 }}>
          {mode === "online" ? "2048 Duel" : mode === "ai" ? "2048 vs AI" : "2048 Local"}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 32, width: "100%" }}>
        {renderBoard(
          leftBoard, "p1", "You", 
          isOnline ? (myPlayer?.score ?? 0) : score, 
          mode === "local" ? "WASD" : "WSAD / ARROWS", 
          p1Win, p1Loss, isOnline && online.lastMover === socket.id
        )}
        {renderBoard(
          rightBoard, "p2", mode === "local" ? "Opponent" : "Opponent (AI)", 
          isOnline ? (otherPlayer?.score ?? 0) : aiScore, 
          mode === "local" ? "ARROWS" : "Auto", 
          p2Win, p2Loss, isOnline && online.lastMover === (otherPlayer?.socketId || "AI")
        )}
      </div>

      {/* ── Global Online Overlays ── */}
      {isOnline && online.status === "waiting" && (
        <GlobalOverlay>
          <p style={S.overlaySub}>Room <code style={S.roomCode}>{roomId}</code></p>
          <p style={S.overlayMain}>Waiting for opponent…</p>
          <p style={S.overlayHint}>Share the room code with a friend</p>
        </GlobalOverlay>
      )}
      {isOnline && online.status === "countdown" && (
        <GlobalOverlay><span style={S.overlayBig}>{online.countdown}</span></GlobalOverlay>
      )}
      {isOnline && online.status === "finished" && (
        <GlobalOverlay>
          <span style={S.overlayBig}>{online.winner === socket.id ? "🏆" : "😔"}</span>
          <p style={S.overlayMain}>{online.winner === socket.id ? "You win!" : "Opponent wins"}</p>
          <p style={S.overlayHint}>{endReasonLabel(online.endReason)}</p>
          <button style={S.btn} onClick={onLeave}>Leave Match</button>
        </GlobalOverlay>
      )}

      {/* ── Global Offline Overlays ── */}
      {!isOnline && status !== "playing" && (
        <div style={{ marginTop: 16 }}>
           <button style={S.btn} onClick={restart}>Play Again</button>
        </div>
      )}

      {/* ── D-Pad (mobile) ── */}
      <DPad onDir={isOnline ? moveOnline : (d) => moveOffline("p1", d)} disabled={isOnline ? online.status !== "playing" : status !== "playing"} />

      {/* ── Leave button ── */}
      {!isOnline && (
        <button style={{ ...S.btn, background: "#334155", marginTop: 4 }} onClick={onLeave}>
          ← Back
        </button>
      )}
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────

function Tile({ val }: { val: number }) {
  const { bg, color } = tileColors(val);
  return (
    <div style={{
      ...S.tile,
      background: bg,
      color,
      fontSize: tileFontSize(val),
      transform: val ? "scale(1)" : "scale(0.97)",
      transition: "background 0.08s ease, transform 0.08s ease",
    }}>
      {val !== 0 ? val : ""}
    </div>
  );
}

function ScoreCard({ label, score, glow, align = "left" }: {
  label: string; score: number; glow?: boolean; align?: "left" | "right"
}) {
  return (
    <div style={{ ...S.scoreCard, textAlign: align, boxShadow: glow ? "0 0 12px #f59563aa" : "none" }}>
      <div style={S.scoreLabel}>{label}</div>
      <div style={S.scoreValue}>{score.toLocaleString()}</div>
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div style={S.overlay}>{children}</div>
  );
}

function GlobalOverlay({ children }: { children: React.ReactNode }) {
  return (
    <div style={S.globalOverlay}>
       <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, background: "#0f172a", padding: 32, borderRadius: 16, border: "2px solid #334155" }}>
          {children}
       </div>
    </div>
  );
}

function DPad({ onDir, disabled }: { onDir: (d: Direction) => void; disabled: boolean }) {
  const B = (dir: Direction, label: string) => (
    <button key={dir} style={{ ...S.dpadBtn, opacity: disabled ? 0.35 : 1 }}
      onPointerDown={e => { e.preventDefault(); if (!disabled) onDir(dir); }}>
      {label}
    </button>
  );
  return (
    <div style={S.dpad}>
      <div style={S.dpadRow}>{B("up", "▲")}</div>
      <div style={S.dpadRow}>{B("left", "◀")}<div style={{ width: 52 }} />{B("right", "▶")}</div>
      <div style={S.dpadRow}>{B("down", "▼")}</div>
    </div>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function blankBoard(): Board {
  return Array.from({ length: 4 }, () => Array(4).fill(0));
}

function endReasonLabel(reason: string | null): string {
  switch (reason) {
    case "tile_2048":     return "Hit 2048 first!";
    case "timeout":       return "Time's up — highest score wins";
    case "no_moves":      return "No moves left";
    case "opponent_left": return "Opponent disconnected";
    default:              return "";
  }
}

// ─── Styles ────────────────────────────────────────────────────────────────

// Smaller board size to accommodate two boards side-by-side
const BOARD_PX = Math.min(280, (typeof window !== "undefined" ? window.innerWidth / 2 : 200) - 24);
const TILE_PX  = (BOARD_PX - 5 * 6) / 4;

const S: Record<string, React.CSSProperties> = {
  root: {
    display: "flex", flexDirection: "column", alignItems: "center",
    gap: 16, padding: 16, userSelect: "none", fontFamily: "'Inter', sans-serif",
    width: "100%", maxWidth: 800, margin: "0 auto", overflowX: "hidden",
  },
  title: { fontWeight: 800, fontSize: "1.5rem", color: "#e2e8f0", letterSpacing: "-0.02em" },
  scoreCard: {
    minWidth: 78, padding: "6px 12px", borderRadius: 8,
    background: "#1e293b", transition: "box-shadow 0.2s",
  },
  scoreLabel: { fontSize: "0.65rem", color: "#64748b", textTransform: "uppercase", letterSpacing: 1, fontWeight: 700 },
  scoreValue: { fontSize: "1.2rem", fontWeight: 800, color: "#f8fafc" },
  boardWrap: { position: "relative" },
  board: {
    display: "grid",
    gridTemplateColumns: `repeat(4, ${TILE_PX}px)`,
    gap: 6, padding: 6,
    background: "#0f172a",
    borderRadius: 12,
    boxShadow: "0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
  },
  tile: {
    width: TILE_PX, height: TILE_PX,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontWeight: 800, borderRadius: 6,
    boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
  },
  overlay: {
    position: "absolute", inset: 0, borderRadius: 12,
    background: "rgba(2, 6, 23, 0.85)", backdropFilter: "blur(4px)",
    display: "flex", flexDirection: "column", alignItems: "center",
    justifyContent: "center", gap: 10,
  },
  globalOverlay: {
    position: "fixed", inset: 0, zIndex: 100,
    background: "rgba(0, 0, 0, 0.7)", backdropFilter: "blur(6px)",
    display: "flex", flexDirection: "column", alignItems: "center",
    justifyContent: "center",
  },
  overlayBig: { fontSize: "3rem", lineHeight: 1 },
  overlayMain: { fontSize: "1.2rem", fontWeight: 800, color: "#f8fafc", margin: 0 },
  overlaySub: { fontSize: "0.8rem", color: "#64748b", margin: 0, textAlign: "center" },
  overlayHint: { fontSize: "0.75rem", color: "#475569", margin: 0, textAlign: "center" },
  roomCode: {
    background: "#1e293b", color: "#fbbf24", padding: "2px 8px",
    borderRadius: 4, fontFamily: "monospace", fontWeight: 700, fontSize: "1rem",
  },
  btn: {
    marginTop: 4, padding: "10px 24px", borderRadius: 8,
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    color: "#fff", fontWeight: 700, fontSize: "0.9rem",
    border: "none", cursor: "pointer",
    boxShadow: "0 4px 12px rgba(99,102,241,0.4)",
    transition: "opacity 0.15s",
  },
  dpad: { display: "flex", flexDirection: "column", alignItems: "center", gap: 4, marginTop: 4 },
  dpadRow: { display: "flex", gap: 4 },
  dpadBtn: {
    width: 52, height: 52,
    background: "#1e293b", border: "1px solid #334155",
    borderRadius: 8, fontSize: "1.1rem", cursor: "pointer",
    color: "#94a3b8", fontWeight: 700, touchAction: "none",
    display: "flex", alignItems: "center", justifyContent: "center",
    transition: "opacity 0.15s",
  },
};
