// roomManager.ts
// Manages all active game rooms in memory

export type GameType = "tictactoe" | "snake" | "pacman" | "2048" | "uno";

export interface Room<GameState = any> {
  id: string;
  gameType: GameType;
  gameState: GameState;
}

// In-memory store: roomId -> Room
const rooms = new Map<string, Room<any>>();

/** Generate a short random room ID */
export function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

/** Create a brand-new room with an initial state */
export function createRoom(roomId: string, gameType: GameType, initialState: any): Room {
  const room: Room = {
    id: roomId,
    gameType,
    gameState: initialState,
  };
  rooms.set(roomId, room);
  return room;
}

/** Find an existing room by ID */
export function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId);
}

/** Get all active rooms */
export function getAllRooms(): Map<string, Room> {
  return rooms;
}

/** Remove a room entirely */
export function deleteRoom(roomId: string): void {
  rooms.delete(roomId);
}

/** Add a player to the room. Generic implementation. */
export function addPlayerToRoom(
  roomId: string,
  socketId: string,
  playerData: any
): boolean {
  const room = rooms.get(roomId);
  if (!room) return false;

  // Let the specific game handlers manage player assignment rules if complex,
  // but we can store a list of players in the generic gameState if it follows a pattern.
  if (room.gameState && Array.isArray(room.gameState.players)) {
    room.gameState.players.push({ id: socketId, ...playerData });
    return true;
  }
  
  return false;
}

/** Remove a player from the room by socket ID */
export function removePlayerFromRoom(roomId: string, socketId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;

  if (room.gameState && Array.isArray(room.gameState.players)) {
    room.gameState.players = room.gameState.players.filter(
      (p: any) => p.id !== socketId
    );
  }

  // If no human players left, clean up the room
  // (Ignoring 'AI' players if they exist in the players array)
  const remainingHumans = room.gameState?.players?.filter((p: any) => p.id !== "AI") || [];
  if (remainingHumans.length === 0) {
    rooms.delete(roomId);
  }
}
