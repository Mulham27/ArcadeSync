// server.ts
// Entry point: sets up Express + Socket.io server

import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { registerGameHandlers } from "./socket/gameHandler";
import { register2048Handlers } from "./socket/game2048Handler";

const PORT = process.env.PORT || 3001;

// ── Express App ────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());

// Health-check endpoint
app.get("/health", (_req, res) => {
  res.json({ status: "ok", message: "ArcadeSync backend is running 🎉" });
});

// ── HTTP + Socket.io Server ────────────────────
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    // In production replace * with your frontend origin
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// ── Socket Connection ──────────────────────────
io.on("connection", (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // Register all game-related event handlers for this socket
  registerGameHandlers(io, socket);
  // register2048Handlers is now called within registerGameHandlers or kept separate.
  // Actually, I'll keep it separate for a moment to avoid breaking 2048 until it's refactored.
  register2048Handlers(io, socket);

  socket.on("disconnect", () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

// ── Start Listening ────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`✅ ArcadeSync backend running on http://localhost:${PORT}`);
});
