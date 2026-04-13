// useSocket.ts
// Creates and returns a single, memoised socket.io-client instance.
// Keeping the socket in a module-level singleton prevents duplicate
// connections when React re-renders the component tree.

import { useEffect } from "react";
import { io, Socket } from "socket.io-client";

// Point this at your backend — change the port if needed
const BACKEND_URL = "http://localhost:3001";

// Module-level singleton — stable across all renders
const socket: Socket = io(BACKEND_URL, {
  autoConnect: false,
  reconnectionAttempts: 5,
});

/**
 * Returns the shared Socket.io client.
 * Connects on first mount, no-op on subsequent renders.
 */
export function useSocket(): Socket {
  useEffect(() => {
    // Connect on mount (no-op if already connected)
    if (!socket.connected) socket.connect();

    return () => {
      // Only disconnect when the top-level App unmounts
      // Child components can safely call this hook without disconnecting
    };
  }, []);

  return socket;
}
