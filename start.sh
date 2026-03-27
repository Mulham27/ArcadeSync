#!/usr/bin/env bash
# start.sh — Install dependencies if needed, then launch backend + frontend

set -e
cd "$(dirname "$0")"

echo "🎮 ArcadeSync — Starting up..."

# Install root deps (concurrently)
if [ ! -d node_modules ]; then
  echo "📦 Installing root dependencies..."
  npm install
fi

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
echo ""

npm run dev
