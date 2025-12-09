import { io, Socket } from "socket.io-client";

export const socket: Socket = io({
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

export function generateUsername(): string {
  const adjectives = ["Ghost", "Cipher", "Vector", "Pulse", "Echo", "Shade", "Flux", "Neon", "Drift", "Apex"];
  const nouns = ["Unit", "Node", "Core", "Agent", "Pilot", "Shard", "Blade", "Spark", "Wave", "Link"];
  const number = Math.floor(Math.random() * 900) + 100;
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  return `${adj}_${noun}_${number}`;
}
