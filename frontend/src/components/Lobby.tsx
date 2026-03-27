// Lobby.tsx
// Shown before a game starts: lets players create or join a room

import { useState } from "react";

interface LobbyProps {
  onCreateRoom: () => void;
  onJoinRoom: (roomId: string) => void;
  error: string | null;
}

export default function Lobby({ onCreateRoom, onJoinRoom, error }: LobbyProps) {
  const [roomIdInput, setRoomIdInput] = useState("");

  const handleJoin = () => {
    const trimmed = roomIdInput.trim().toUpperCase();
    if (trimmed.length > 0) onJoinRoom(trimmed);
  };

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-sm animate-fade-in">

      {/* Hero icon */}
      <div className="flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-2xl shadow-indigo-500/40 text-5xl">
        ⚡
      </div>

      <div className="text-center">
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-rose-400 bg-clip-text text-transparent">
          Multiplayer Arena
        </h1>
        <p className="mt-2 text-slate-400 text-sm font-medium">Establish a secure connection for real-time combat</p>
      </div>

      {/* Error message */}
      {error && (
        <div className="w-full px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm text-center font-medium">
          ⚠️ {error}
        </div>
      )}

      {/* Create room */}
      <button
        id="btn-create-room"
        onClick={onCreateRoom}
        className="w-full py-4 rounded-2xl font-bold text-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 active:scale-95 transition-all shadow-xl shadow-indigo-600/30 text-white"
      >
        ✨ Create New Room
      </button>

      {/* Divider */}
      <div className="flex items-center w-full gap-3">
        <div className="flex-1 h-px bg-slate-700" />
        <span className="text-slate-500 text-xs font-semibold uppercase tracking-widest">or join</span>
        <div className="flex-1 h-px bg-slate-700" />
      </div>

      {/* Join room */}
      <div className="flex flex-col gap-3 w-full">
        <input
          id="input-room-id"
          type="text"
          placeholder="Enter Room ID (e.g. AB12CD)"
          value={roomIdInput}
          onChange={(e) => setRoomIdInput(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && handleJoin()}
          maxLength={8}
          className="w-full px-5 py-4 rounded-2xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 font-mono text-center text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
        />
        <button
          id="btn-join-room"
          onClick={handleJoin}
          disabled={roomIdInput.trim().length === 0}
          className="w-full py-4 rounded-2xl font-bold text-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all text-white"
        >
          🚀 Join Room
        </button>
      </div>
    </div>
  );
}
