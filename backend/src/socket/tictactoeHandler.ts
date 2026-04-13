// tictactoeHandler.ts
// Handles TTT socket events specifically

import { Server, Socket } from "socket.io";
import { getRoom, addPlayerToRoom } from "./roomManager";
import { checkWinner, checkDraw, resetGameState, PlayerSymbol, TicTacToeGameState } from "./tictactoeLogic";

export function registerTictactoeHandlers(io: Server, socket: Socket): void {
  // ─────────────────────────────────────────────
  // CLIENT → SERVER: "move_made"
  // ─────────────────────────────────────────────
  socket.on("ttt:make_move", ({ roomId, index }: { roomId: string; index: number }) => {
    const room = getRoom(roomId);
    if (!room || room.gameType !== "tictactoe") return;

    const gameState = room.gameState as TicTacToeGameState;
    if (gameState.gameOver) return;
    if (index < 0 || index > 8) return;
    if (gameState.board[index] !== "") return;

    const playerEntry = gameState.players.find((p) => p.id === socket.id);
    if (!playerEntry || playerEntry.symbol !== gameState.currentPlayer) return;

    // Apply the move
    gameState.board[index] = gameState.currentPlayer;

    // Broadcast the updated board to both players
    io.to(roomId).emit("ttt:move_made", {
      board: gameState.board,
      index,
      symbol: gameState.currentPlayer,
    });

    // Check win/draw
    const winner = checkWinner(gameState.board);
    if (winner) {
      gameState.gameOver = true;
      gameState.winner = winner;
      gameState.scores[winner] += 1;
      io.to(roomId).emit("ttt:game_over", { winner, board: gameState.board, scores: gameState.scores });
      return;
    }

    if (checkDraw(gameState.board)) {
      gameState.gameOver = true;
      gameState.winner = "draw";
      gameState.scores.draws += 1;
      io.to(roomId).emit("ttt:game_over", { winner: "draw", board: gameState.board, scores: gameState.scores });
      return;
    }

    // Switch turn
    gameState.currentPlayer = gameState.currentPlayer === "X" ? "O" : "X" as PlayerSymbol;
    io.to(roomId).emit("ttt:turn_changed", { currentPlayer: gameState.currentPlayer });
  });

  // ─────────────────────────────────────────────
  // CLIENT → SERVER: "restart_game"
  // ─────────────────────────────────────────────
  socket.on("ttt:restart_game", ({ roomId }: { roomId: string }) => {
    const room = getRoom(roomId);
    if (!room || room.gameType !== "tictactoe") return;
    
    room.gameState = resetGameState(room.gameState as TicTacToeGameState);
    io.to(roomId).emit("game_start", { gameState: room.gameState, gameType: "tictactoe" });
  });
}
