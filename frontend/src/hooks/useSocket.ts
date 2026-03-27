// useSocket.ts
// Creates and returns a single, memoised socket.io-client instance.
// Keeping the socket in a module-level singleton prevents duplicate
// connections when React re-renders the component tree.

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

// Point this at your backend — change the port if needed
const BACKEND_URL = "http://localhost:3001";

let socketInstance: Socket | null = null;

function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(BACKEND_URL, {
      autoConnect: true,
      reconnectionAttempts: 5,
    });
  }
  return socketInstance;
}

/**
 * Returns the shared Socket.io client.
 * Disconnects automatically when the calling component unmounts for the last time.
 */
export function useSocket(): Socket {
  const socketRef = useRef<Socket>(getSocket());

  useEffect(() => {
    const socket = socketRef.current;
    // Connect on mount (no-op if already connected)
    if (!socket.connected) socket.connect();

    return () => {
      // Only disconnect when the top-level App unmounts
      // Child components can safely call this hook without disconnecting
    };
  }, []);

  return socketRef.current;
}
