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
  channel: string;
}

interface ConnectedUser {
  id: string;
  username: string;
  joinedAt: number;
  level: number;
  xp: number;
  rank: string;
  status: string;
}

interface GameRoom {
  id: string;
  gameType: "tictactoe" | "rps" | "pixel" | "battleship";
  players: { id: string; username: string }[];
  state: TicTacToeState | RPSState | PixelState | BattleshipState;
  createdAt: number;
  status: "waiting" | "playing" | "finished";
}

interface BattleshipState {
  boards: { [playerId: string]: (string | null)[][] }; // null, ship, hit, miss
  ships: { [playerId: string]: { type: string, positions: [number, number][], hits: number }[] };
  currentTurn: string;
  phase: "placement" | "battle";
  winner: string | null;
}

interface TicTacToeState {
  board: (string | null)[];
  currentTurn: string;
  winner: string | null;
}

interface RPSState {
  choices: { [playerId: string]: "rock" | "paper" | "scissors" | null };
  scores: { [playerId: string]: number };
  round: number;
  roundResult: { winner: string | null; message: string } | null;
}

interface PixelState {
  pixels: { [key: string]: string };
}

const inMemoryStore = {
  messages: [] as ChatMessage[],
  users: new Map<string, ConnectedUser>(),
  gameRooms: new Map<string, GameRoom>(),
  typingUsers: new Set<string>(),
};

function checkTicTacToeWinner(board: (string | null)[]): string | null {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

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
        joinedAt: Date.now(),
        level: 1,
        xp: 0,
        rank: "RECRUIT",
        status: "online"
      };
      
      inMemoryStore.users.set(socket.id, user);
      
      const opsChannelHistory = inMemoryStore.messages.filter(m => m.channel === "command-ops");
      const arenaChannelHistory = inMemoryStore.messages.filter(m => m.channel === "tactical-arena");
      const engChannelHistory = inMemoryStore.messages.filter(m => m.channel === "engineering");
      const broadcastChannelHistory = inMemoryStore.messages.filter(m => m.channel === "broadcast");

      socket.emit("chat_history", {
        "command-ops": opsChannelHistory,
        "tactical-arena": arenaChannelHistory,
        "engineering": engChannelHistory,
        "broadcast": broadcastChannelHistory
      });
      
      const systemMessage: ChatMessage = {
        id: `${Date.now()}-${socket.id}`,
        user: "System",
        text: `User '${username}' has joined the channel.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: "system",
        channel: "command-ops"
      };
      
      inMemoryStore.messages.push(systemMessage);
      if (inMemoryStore.messages.length > 50) {
        inMemoryStore.messages.shift();
      }
      
      io.emit("user_joined", systemMessage);
      io.emit("user_list", Array.from(inMemoryStore.users.values()));
      
      console.log(`[Socket.IO] ${username} joined chat`);
    });

    socket.on("send_message", (data: { text: string, channel: string }) => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;

      const message: ChatMessage = {
        id: `${Date.now()}-${socket.id}`,
        user: user.username,
        text: data.text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: "user",
        channel: data.channel || "command-ops"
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

    // Game events
    socket.on("find_game", (gameType: "tictactoe" | "rps") => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;

      // Find an existing waiting room or create new one
      let room: GameRoom | undefined;
      for (const [id, r] of inMemoryStore.gameRooms) {
        if (r.gameType === gameType && r.status === "waiting" && r.players.length < 2) {
          room = r;
          break;
        }
      }

      if (room) {
        // Join existing room
        room.players.push({ id: socket.id, username: user.username });
        room.status = "playing";
        socket.join(room.id);

        if (gameType === "tictactoe") {
          (room.state as TicTacToeState).currentTurn = room.players[0].id;
        }

        io.to(room.id).emit("game_started", {
          roomId: room.id,
          players: room.players,
          state: room.state,
          yourSymbol: room.players[0].id === socket.id ? "X" : "O"
        });
        console.log(`[Game] ${user.username} joined ${gameType} room ${room.id}`);
      } else {
        // Create new room
        const roomId = `${gameType}-${Date.now()}`;
        const initialState = gameType === "tictactoe" 
          ? { board: Array(9).fill(null), currentTurn: socket.id, winner: null } as TicTacToeState
          : { choices: {}, scores: {}, round: 1, roundResult: null } as RPSState;

        const newRoom: GameRoom = {
          id: roomId,
          gameType,
          players: [{ id: socket.id, username: user.username }],
          state: initialState,
          createdAt: Date.now(),
          status: "waiting"
        };

        if (gameType === "rps") {
          (newRoom.state as RPSState).scores[socket.id] = 0;
        }

        inMemoryStore.gameRooms.set(roomId, newRoom);
        socket.join(roomId);
        socket.emit("waiting_for_opponent", { roomId, gameType });
        console.log(`[Game] ${user.username} created ${gameType} room ${roomId}`);
      }
    });

    socket.on("game_move", (data: { roomId: string; move: any }) => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;

      const room = inMemoryStore.gameRooms.get(data.roomId);
      if (!room || room.status !== "playing") return;

      const playerIndex = room.players.findIndex(p => p.id === socket.id);
      if (playerIndex === -1) return;

      if (room.gameType === "tictactoe") {
        const state = room.state as TicTacToeState;
        const cellIndex = data.move.cellIndex as number;

        if (state.currentTurn !== socket.id || state.board[cellIndex] !== null || state.winner) {
          return;
        }

        const symbol = playerIndex === 0 ? "X" : "O";
        state.board[cellIndex] = symbol;

        // Check winner
        const winner = checkTicTacToeWinner(state.board);
        if (winner) {
          state.winner = winner === "X" ? room.players[0].username : room.players[1].username;
          room.status = "finished";
        } else if (state.board.every(cell => cell !== null)) {
          state.winner = "draw";
          room.status = "finished";
        } else {
          state.currentTurn = room.players[playerIndex === 0 ? 1 : 0].id;
        }

        io.to(room.id).emit("game_update", {
          roomId: room.id,
          state: state,
          lastMove: { cellIndex, symbol, player: user.username }
        });

      } else if (room.gameType === "rps") {
        const state = room.state as RPSState;
        const choice = data.move.choice as "rock" | "paper" | "scissors";

        state.choices[socket.id] = choice;
        socket.to(room.id).emit("opponent_chose", { playerId: socket.id });

        // Check if both players have chosen
        if (room.players.every(p => state.choices[p.id])) {
          const p1 = room.players[0];
          const p2 = room.players[1];
          const c1 = state.choices[p1.id]!;
          const c2 = state.choices[p2.id]!;

          let winnerId: string | null = null;
          let message = "";

          if (c1 === c2) {
            message = "Draw!";
          } else if (
            (c1 === "rock" && c2 === "scissors") ||
            (c1 === "paper" && c2 === "rock") ||
            (c1 === "scissors" && c2 === "paper")
          ) {
            winnerId = p1.id;
            state.scores[p1.id] = (state.scores[p1.id] || 0) + 1;
            message = `${p1.username} wins with ${c1}!`;
          } else {
            winnerId = p2.id;
            state.scores[p2.id] = (state.scores[p2.id] || 0) + 1;
            message = `${p2.username} wins with ${c2}!`;
          }

          state.roundResult = { winner: winnerId, message };

          io.to(room.id).emit("rps_round_result", {
            roomId: room.id,
            choices: { [p1.id]: c1, [p2.id]: c2 },
            scores: state.scores,
            round: state.round,
            result: state.roundResult,
            players: room.players
          });

          // Reset for next round
          state.choices = {};
          state.round++;
        }
      }
    });

    socket.on("leave_game", (roomId: string) => {
      const room = inMemoryStore.gameRooms.get(roomId);
      if (!room) return;

      socket.leave(roomId);
      room.players = room.players.filter(p => p.id !== socket.id);

      if (room.players.length === 0) {
        inMemoryStore.gameRooms.delete(roomId);
      } else {
        room.status = "finished";
        io.to(roomId).emit("opponent_left", { roomId });
      }
    });

    socket.on("rematch_request", (roomId: string) => {
      const room = inMemoryStore.gameRooms.get(roomId);
      if (!room || room.players.length !== 2) return;

      socket.to(roomId).emit("rematch_requested", { roomId, from: socket.id });
    });

    socket.on("rematch_accept", (roomId: string) => {
      const room = inMemoryStore.gameRooms.get(roomId);
      if (!room) return;

      room.status = "playing";
      if (room.gameType === "tictactoe") {
        room.state = { board: Array(9).fill(null), currentTurn: room.players[0].id, winner: null };
      } else if (room.gameType === "rps") {
        room.state = { choices: {}, scores: {}, round: 1, roundResult: null };
        room.players.forEach(p => (room.state as RPSState).scores[p.id] = 0);
      }

      io.to(roomId).emit("game_started", {
        roomId: room.id,
        players: room.players,
        state: room.state
      });
    });

    // PixelWall collaborative events
    socket.on("join_pixel_wall", () => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;

      let pixelRoom = inMemoryStore.gameRooms.get("pixel-wall");
      if (!pixelRoom) {
        pixelRoom = {
          id: "pixel-wall",
          gameType: "pixel",
          players: [],
          state: { pixels: {} } as PixelState,
          createdAt: Date.now(),
          status: "playing"
        };
        inMemoryStore.gameRooms.set("pixel-wall", pixelRoom);
      }

      if (!pixelRoom.players.find(p => p.id === socket.id)) {
        pixelRoom.players.push({ id: socket.id, username: user.username });
      }
      socket.join("pixel-wall");

      socket.emit("pixel_state", { pixels: (pixelRoom.state as PixelState).pixels });
      io.to("pixel-wall").emit("pixel_users", pixelRoom.players.map(p => p.username));
    });

    socket.on("pixel_draw", (data: { key: string; color: string }) => {
      const pixelRoom = inMemoryStore.gameRooms.get("pixel-wall");
      if (!pixelRoom) return;

      (pixelRoom.state as PixelState).pixels[data.key] = data.color;
      socket.to("pixel-wall").emit("pixel_update", data);
    });

    socket.on("pixel_clear", () => {
      const pixelRoom = inMemoryStore.gameRooms.get("pixel-wall");
      if (!pixelRoom) return;

      (pixelRoom.state as PixelState).pixels = {};
      io.to("pixel-wall").emit("pixel_cleared");
    });

    socket.on("disconnect", () => {
      const user = inMemoryStore.users.get(socket.id);
      
      if (user) {
        // Clean up game rooms
        for (const [roomId, room] of inMemoryStore.gameRooms) {
          const playerIndex = room.players.findIndex(p => p.id === socket.id);
          if (playerIndex !== -1) {
            room.players.splice(playerIndex, 1);
            if (room.players.length === 0 && roomId !== "pixel-wall") {
              inMemoryStore.gameRooms.delete(roomId);
            } else if (room.gameType !== "pixel") {
              room.status = "finished";
              io.to(roomId).emit("opponent_left", { roomId });
            } else {
              io.to("pixel-wall").emit("pixel_users", room.players.map(p => p.username));
            }
          }
        }

        const systemMessage: ChatMessage = {
          id: `${Date.now()}-${socket.id}`,
          user: "System",
          text: `User '${user.username}' has left the channel.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: "system",
          channel: "command-ops"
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
