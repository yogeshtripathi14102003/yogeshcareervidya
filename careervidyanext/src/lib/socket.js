"use client";

import { io } from "socket.io-client";

let socket = null;

/** Opens (or reuses) the shared Socket.IO connection, authenticated with
 * the current access token. Call disconnectSocket() on logout. */
export function connectSocket() {
  if (typeof window === "undefined") return null;

  const token = localStorage.getItem("accessToken");
  if (!token) return null;

  if (socket && socket.connected) {
    return socket;
  }

  if (socket) {
    // Token may have changed (refresh/login) — reconnect with the new one.
    socket.disconnect();
  }

  // Same origin as the website: /socket.io/* is proxied to the backend
  // (nginx in production, next.config.mjs rewrite in dev), so the browser
  // never learns the backend address.
  socket = io({
    path: "/socket.io",
    auth: (cb) => cb({ token: localStorage.getItem("accessToken") }),
    withCredentials: true,
    transports: ["polling", "websocket"], // polling first works through any proxy, then upgrades
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 2000,
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
