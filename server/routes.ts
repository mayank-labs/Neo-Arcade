import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { Server as SocketIOServer } from "socket.io";

interface ChatMessage {
  id: string;
  user: string;
  text: string;
  time: string;
  type: "system" | "user" | "bot";
}

interface ConnectedUser {
  id: string;
  username: string;
  joinedAt: number;
}

interface GameRoom {
  id: string;
  gameType: "tictactoe" | "rps" | "pixel";
  players: string[];
  state: any;
  createdAt: number;
}

const inMemoryStore = {
  messages: [] as ChatMessage[],
  users: new Map<string, ConnectedUser>(),
  gameRooms: new Map<string, GameRoom>(),
  typingUsers: new Set<string>(),
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.on("connection", (socket) => {
    console.log(`[Socket.IO] User connected: ${socket.id}`);

    socket.on("join_chat", (username: string) => {
      const user: ConnectedUser = {
        id: socket.id,
        username,
        joinedAt: Date.now()
      };
      
      inMemoryStore.users.set(socket.id, user);
      
      socket.emit("chat_history", [...inMemoryStore.messages]);
      
      const systemMessage: ChatMessage = {
        id: `${Date.now()}-${socket.id}`,
        user: "System",
        text: `User '${username}' has joined the channel.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: "system"
      };
      
      inMemoryStore.messages.push(systemMessage);
      if (inMemoryStore.messages.length > 50) {
        inMemoryStore.messages.shift();
      }
      
      io.emit("user_joined", systemMessage);
      io.emit("user_list", Array.from(inMemoryStore.users.values()));
      
      console.log(`[Socket.IO] ${username} joined chat`);
    });

    socket.on("send_message", (data: { text: string }) => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;

      const message: ChatMessage = {
        id: `${Date.now()}-${socket.id}`,
        user: user.username,
        text: data.text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: "user"
      };

      inMemoryStore.messages.push(message);
      if (inMemoryStore.messages.length > 50) {
        inMemoryStore.messages.shift();
      }

      io.emit("new_message", message);
      console.log(`[Socket.IO] Message from ${user.username}: ${data.text}`);
    });

    socket.on("typing_start", () => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;
      
      inMemoryStore.typingUsers.add(user.username);
      socket.broadcast.emit("user_typing", Array.from(inMemoryStore.typingUsers));
    });

    socket.on("typing_stop", () => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;
      
      inMemoryStore.typingUsers.delete(user.username);
      socket.broadcast.emit("user_typing", Array.from(inMemoryStore.typingUsers));
    });

    socket.on("disconnect", () => {
      const user = inMemoryStore.users.get(socket.id);
      
      if (user) {
        const systemMessage: ChatMessage = {
          id: `${Date.now()}-${socket.id}`,
          user: "System",
          text: `User '${user.username}' has left the channel.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: "system"
        };
        
        inMemoryStore.messages.push(systemMessage);
        if (inMemoryStore.messages.length > 50) {
          inMemoryStore.messages.shift();
        }
        
        inMemoryStore.typingUsers.delete(user.username);
        inMemoryStore.users.delete(socket.id);
        
        io.emit("user_left", systemMessage);
        io.emit("user_list", Array.from(inMemoryStore.users.values()));
        
        console.log(`[Socket.IO] ${user.username} disconnected`);
      }
    });
  });

  return httpServer;
}
