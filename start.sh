#!/usr/bin/env bash
# start.sh — Install dependencies if needed, then launch backend + frontend

set -e
cd "$(dirname "$0")"

echo "🎮 ArcadeSync — Starting up..."

# Install backend deps
if [ ! -d backend/node_modules ]; then
  echo "📦 Installing backend dependencies..."
  (cd backend && npm install)
fi

# Install frontend deps
if [ ! -d frontend/node_modules ]; then
  echo "📦 Installing frontend dependencies..."
  (cd frontend && npm install)
fi

echo ""
echo "🚀 Starting backend  → http://localhost:3001"
echo "🌐 Starting frontend → http://localhost:5173"
echo "Press Ctrl+C to stop both."
echo ""

# Start backend in the background
(cd backend && npm run dev) &
BACKEND_PID=$!

# Ensure backend stops when the script exits (e.g., via Ctrl+C)
trap "kill $BACKEND_PID 2>/dev/null" EXIT

# Start frontend in the foreground
(cd frontend && npm run dev)
