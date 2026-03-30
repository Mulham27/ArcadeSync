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

### ▶️ 1. Start the App
The easiest way to start both the frontend and backend servers is using the provided start script. (In many editors, you can click a "Run" button directly on this code block):

```bash
./start.sh
```
This will automatically:
- Install any missing dependencies
- Start the WebSocket backend on `http://localhost:3001`
- Start the Vite frontend on `http://localhost:5173`

### ⏸️ 2. Stop the App
To stop the servers gracefully, press **`Ctrl + C`** in the terminal where `start.sh` is running. 

> **Important:** Always stop the server gracefully using `Ctrl + C` before closing your terminal or opening a new one.

### 🛑 3. Force Stop / Clean Ports (Fix 5174 issue)
If you didn't stop the server properly, the Vite server will find port `5173` occupied and automatically switch to `5174`, causing an infinite browser reload loop.

**How to fix it:**
Run the following script to kill all lingering Node/Vite processes and free up the ports. Then you can start the app again!

```bash
# Force stop all background ArcadeSync processes
pkill -f "vite" ; pkill -f "node"
```
