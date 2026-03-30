# ArcadeSync

ArcadeSync is a comprehensive multi-game arcade platform that brings classic gaming experiences into a unified, modern web application.

## 🎮 Features

- **Multi-Game Space**: A centralized hub to select and launch different arcade games seamlessly.
- **Classic Games**: Play timeless favorites including **Tic-Tac-Toe**, **Snake**, and **Pac-Man**.
- **Versatile Game Modes**:
  - **Local Multiplayer**: Play against a friend on the same device.
  - **Online Multiplayer**: Connect and compete with players globally via real-time WebSockets.
  - **Player vs AI**: Challenge the computer with adjustable difficulty levels (Easy, Medium, Hard) powered by advanced AI algorithms (e.g., Minimax for Tic-Tac-Toe).
- **Responsive Controls**: Smooth, bug-free gameplay with intuitive keyboard controls for precise movement and responsive input handling.
- **Scoreboard Tracking**: Keep track of game scores, including wins, losses, and draws for competitive play.

## 💻 Tech Stack

- **Frontend**: React, TypeScript, Vite
- **Backend**: Node.js, WebSockets (ws)
- **Tooling**: Convenient `start.sh` script to automate launching both frontend and backend services locally.

## 🚀 Getting Started

### 1. Running the App
The easiest way to start both the frontend and backend servers is using the provided start script:

```bash
./start.sh
```
This will automatically:
- Install any missing dependencies
- Start the WebSocket backend on `http://localhost:3001`
- Start the Vite frontend on `http://localhost:5173`

### 2. Stopping the App
To stop the servers, simply press **`Ctrl + C`** in the terminal where `start.sh` is running. 

> **Important:** Always stop the server gracefully using `Ctrl + C` before closing your terminal or opening a new one.

### 3. Troubleshooting: Port Conflicts (e.g., localhost:5174)
If you don't stop the server properly (or if a process crashes in the background), the Vite development server will find port `5173` occupied and automatically switch to `5174`, `5175`, etc. 

This can cause your browser (which is trying to load `5173`) to get stuck in an infinite reload loop.

**How to fix it:**
If you notice the app trying to run on `5174` or higher, kill all lingering Node/Vite processes to free up the ports:

```bash
# On Linux / macOS:
pkill -f "vite"
pkill -f "node"
```
After running the kill command, start the app again with `./start.sh`. It should now correctly bind to port `5173`.
