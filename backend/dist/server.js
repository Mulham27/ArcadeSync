"use strict";
// server.ts
// Entry point: sets up Express + Socket.io server
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const cors_1 = __importDefault(require("cors"));
const socket_io_1 = require("socket.io");
const gameHandler_1 = require("./socket/gameHandler");
const PORT = process.env.PORT || 3001;
// ── Express App ────────────────────────────────
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Health-check endpoint
app.get("/health", (_req, res) => {
    res.json({ status: "ok", message: "ArcadeSync backend is running 🎉" });
});
// ── HTTP + Socket.io Server ────────────────────
const httpServer = http_1.default.createServer(app);
const io = new socket_io_1.Server(httpServer, {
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
    (0, gameHandler_1.registerGameHandlers)(io, socket);
    socket.on("disconnect", () => {
        console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
});
// ── Start Listening ────────────────────────────
httpServer.listen(PORT, () => {
    console.log(`✅ ArcadeSync backend running on http://localhost:${PORT}`);
});
