# ArcadeSync 🕹️

ArcadeSync is a professional, multi-game arcade platform built with a modern, feature-based architecture. It provides a unified space for classic and modern web-based games with support for Local, AI, and Online multiplayer modes.

## 🎮 Features

| Game | Modes | Key Logic |
| :--- | :--- | :--- |
| **Tic-Tac-Toe** | Local / AI / Online | Minimax Algorithm, Real-time Sync |
| **Snake** | Local / AI | Dynamic Growth, Self-collision physics |
| **Pac-Man** | Local / AI | BFS Pathfinding for Ghosts, Power-pellets |
| **UNO** | Local / AI | Full Rule Engine, Wild Card UI, Card Physics |
| **2048** | Local / AI / Online | Grid Merging, Strategic AI decision-making |

## 🏗️ Project Architecture (Bulletproof Design)

The project follows a **Feature-Based** modular architecture for maximum maintainability and independent scaling.

### Frontend (`/frontend`)
Instead of global folders, everything is encapsulated within `src/features/`:
- **Encapsulation**: Each game (e.g., `features/uno`) contains its own `components/`, `hooks/`, `utils/`, and `types.ts`.
- **Global Synergy**: Common UI components and shared game types are maintained in root directories for consistency.

### Backend (`/backend`)
A pluggable handler system using **Socket.io**:
- **Generic Room Manager**: A centralized, game-agnostic session tracker.
- **Specialized Handlers**: Independent logic for TTT, 2048, and generic real-time synchronization.

## 💻 Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion
- **Backend**: Node.js, Socket.io, TypeScript
- **Tooling**: Unified `start.sh` automation, ESLint strict mode

## 🚀 Getting Started

### 1. Unified Startup
The fastest way to launch the entire ecosystem:
```bash
./start.sh
```
- **Backend**: `http://localhost:3001`
- **Frontend**: `http://localhost:5173`

### 2. Manual Installation
If you prefer running them separately:
```bash
# Backend
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

## 🛠️ Maintenance & Cleanup
If you encounter port conflicts (e.g., Vite switching to 5174):
```bash
# Force stop all lingering processes
pkill -f "vite" ; pkill -f "node"
```
