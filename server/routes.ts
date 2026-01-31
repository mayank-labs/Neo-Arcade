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
  wins: number;
  gamesPlayed: number;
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
  boards: { [playerId: string]: (string | null)[][] };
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
    socket.on("join_chat", (username: string) => {
      const user: ConnectedUser = {
        id: socket.id,
        username,
        joinedAt: Date.now(),
        level: 1,
        xp: 0,
        rank: "RECRUIT",
        status: "online",
        wins: 0,
        gamesPlayed: 0
      };
      
      inMemoryStore.users.set(socket.id, user);
      
      const channels = ["command-ops", "tactical-arena", "engineering", "broadcast"];
      const history: { [key: string]: ChatMessage[] } = {};
      channels.forEach(ch => {
        history[ch] = inMemoryStore.messages.filter(m => m.channel === ch);
      });

      socket.emit("chat_history", history);
      
      const systemMessage: ChatMessage = {
        id: `${Date.now()}-${socket.id}`,
        user: "System",
        text: `User '${username}' has joined the channel.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: "system",
        channel: "command-ops"
      };
      
      inMemoryStore.messages.push(systemMessage);
      io.emit("user_joined", systemMessage);
      io.emit("user_list", Array.from(inMemoryStore.users.values()));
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
      if (inMemoryStore.messages.length > 200) inMemoryStore.messages.shift();
      io.emit("new_message", message);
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

    socket.on("find_game", (gameType: "tictactoe" | "rps" | "battleship") => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;

      let room: GameRoom | undefined;
      for (const [id, r] of inMemoryStore.gameRooms) {
        if (r.gameType === gameType && r.status === "waiting" && r.players.length < 2) {
          room = r;
          break;
        }
      }

      if (room) {
        room.players.push({ id: socket.id, username: user.username });
        room.status = "playing";
        socket.join(room.id);

        if (gameType === "tictactoe") {
          (room.state as TicTacToeState).currentTurn = room.players[0].id;
        } else if (gameType === "battleship") {
          const bsState = room.state as BattleshipState;
          bsState.boards[socket.id] = Array(10).fill(null).map(() => Array(10).fill(null));
          bsState.currentTurn = room.players[0].id;
        }

        io.to(room.id).emit("game_started", {
          roomId: room.id,
          players: room.players,
          state: room.state,
          yourSymbol: gameType === "tictactoe" ? (room.players[0].id === socket.id ? "X" : "O") : undefined
        });
      } else {
        const roomId = `${gameType}-${Date.now()}`;
        let initialState: any;
        
        if (gameType === "tictactoe") {
          initialState = { board: Array(9).fill(null), currentTurn: socket.id, winner: null };
        } else if (gameType === "rps") {
          initialState = { choices: {}, scores: {}, round: 1, roundResult: null };
        } else if (gameType === "battleship") {
          initialState = { 
            boards: { [socket.id]: Array(10).fill(null).map(() => Array(10).fill(null)) },
            ships: {},
            currentTurn: socket.id,
            phase: "placement",
            winner: null
          };
        }

        const newRoom: GameRoom = {
          id: roomId,
          gameType,
          players: [{ id: socket.id, username: user.username }],
          state: initialState,
          createdAt: Date.now(),
          status: "waiting"
        };

        if (gameType === "rps") (newRoom.state as RPSState).scores[socket.id] = 0;

        inMemoryStore.gameRooms.set(roomId, newRoom);
        socket.join(roomId);
        socket.emit("waiting_for_opponent", { roomId, gameType });
      }
    });

    socket.on("game_move", (data: { roomId: string; move: any }) => {
      const user = inMemoryStore.users.get(socket.id);
      if (!user) return;
      const room = inMemoryStore.gameRooms.get(data.roomId);
      if (!room || room.status !== "playing") return;

      if (room.gameType === "battleship") {
        const state = room.state as BattleshipState;
        if (state.phase === "battle" && state.currentTurn === socket.id) {
          const { row, col } = data.move;
          const opponentId = room.players.find(p => p.id !== socket.id)?.id;
          if (!opponentId) return;

          const cell = state.boards[opponentId][row][col];
          if (cell === "hit" || cell === "miss") return;

          const isHit = cell === "ship";
          state.boards[opponentId][row][col] = isHit ? "hit" : "miss";
          
          const hasShips = state.boards[opponentId].some(r => r.includes("ship"));
          if (!hasShips) {
            state.winner = user.username;
            room.status = "finished";
            user.xp += 100;
            user.wins += 1;
            if (user.xp >= 1000) { user.level += 1; user.xp = 0; }
          } else {
            state.currentTurn = opponentId;
          }
          io.to(room.id).emit("game_update", { roomId: room.id, state });
        } else if (state.phase === "placement") {
          const { positions } = data.move;
          positions.forEach(([r, c]: [number, number]) => {
            state.boards[socket.id][r][c] = "ship";
          });

          const allPlaced = room.players.every(p => 
            state.boards[p.id] && state.boards[p.id].some(r => r.includes("ship"))
          );

          if (allPlaced && room.players.length === 2) state.phase = "battle";
          io.to(room.id).emit("game_update", { roomId: room.id, state });
        }
      }
    });

    socket.on("disconnect", () => {
      const user = inMemoryStore.users.get(socket.id);
      if (user) {
        Array.from(inMemoryStore.gameRooms.entries()).forEach(([roomId, room]) => {
          const playerIndex = room.players.findIndex(p => p.id === socket.id);
          if (playerIndex !== -1) {
            room.players.splice(playerIndex, 1);
            if (room.players.length === 0 && roomId !== "pixel-wall") {
              inMemoryStore.gameRooms.delete(roomId);
            } else {
              room.status = "finished";
              io.to(roomId).emit("opponent_left", { roomId });
            }
          }
        });

        const systemMessage: ChatMessage = {
          id: `${Date.now()}-${socket.id}`,
          user: "System",
          text: `User '${user.username}' has left the channel.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: "system",
          channel: "command-ops"
        };
        
        inMemoryStore.messages.push(systemMessage);
        inMemoryStore.typingUsers.delete(user.username);
        inMemoryStore.users.delete(socket.id);
        io.emit("user_left", systemMessage);
        io.emit("user_list", Array.from(inMemoryStore.users.values()));
      }
    });
  });

  return httpServer;
}
