import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { RefreshCw, X, Circle, Users, Loader2 } from "lucide-react";
import { socket } from "@/lib/socket";

type GameMode = "menu" | "finding" | "playing";

interface Player {
  id: string;
  username: string;
}

interface GameState {
  board: (string | null)[];
  currentTurn: string;
  winner: string | null;
}

export default function TicTacToe() {
  const [mode, setMode] = useState<GameMode>("menu");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [mySymbol, setMySymbol] = useState<"X" | "O" | null>(null);
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [currentTurn, setCurrentTurn] = useState<string>("");
  const [winner, setWinner] = useState<string | null>(null);
  const [rematchRequested, setRematchRequested] = useState(false);

  useEffect(() => {
    const handleGameStarted = (data: { roomId: string; players: Player[]; state: GameState; yourSymbol?: string }) => {
      setRoomId(data.roomId);
      setPlayers(data.players);
      setBoard(data.state.board);
      setCurrentTurn(data.state.currentTurn);
      setWinner(null);
      setMode("playing");
      setRematchRequested(false);
      const myIndex = data.players.findIndex(p => p.id === socket.id);
      setMySymbol(myIndex === 0 ? "X" : "O");
    };

    const handleWaiting = (data: { roomId: string }) => {
      setRoomId(data.roomId);
      setMode("finding");
    };

    const handleGameUpdate = (data: { roomId: string; state: GameState }) => {
      setBoard(data.state.board);
      setCurrentTurn(data.state.currentTurn);
      if (data.state.winner) {
        setWinner(data.state.winner);
      }
    };

    const handleOpponentLeft = () => {
      setWinner("Opponent left");
    };

    const handleRematchRequested = () => {
      setRematchRequested(true);
    };

    socket.on("game_started", handleGameStarted);
    socket.on("waiting_for_opponent", handleWaiting);
    socket.on("game_update", handleGameUpdate);
    socket.on("opponent_left", handleOpponentLeft);
    socket.on("rematch_requested", handleRematchRequested);

    return () => {
      socket.off("game_started", handleGameStarted);
      socket.off("waiting_for_opponent", handleWaiting);
      socket.off("game_update", handleGameUpdate);
      socket.off("opponent_left", handleOpponentLeft);
      socket.off("rematch_requested", handleRematchRequested);
    };
  }, []);

  const findGame = () => {
    socket.emit("find_game", "tictactoe");
    setMode("finding");
  };

  const handleClick = (i: number) => {
    if (!roomId || winner || board[i] || currentTurn !== socket.id) return;
    socket.emit("game_move", { roomId, move: { cellIndex: i } });
  };

  const requestRematch = () => {
    if (roomId) {
      socket.emit("rematch_request", roomId);
    }
  };

  const acceptRematch = () => {
    if (roomId) {
      socket.emit("rematch_accept", roomId);
    }
  };

  const leaveGame = () => {
    if (roomId) {
      socket.emit("leave_game", roomId);
    }
    setMode("menu");
    setRoomId(null);
    setPlayers([]);
    setBoard(Array(9).fill(null));
    setWinner(null);
  };

  const isMyTurn = currentTurn === socket.id;
  const opponent = players.find(p => p.id !== socket.id);

  if (mode === "menu") {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 gap-8">
        <div className="text-2xl font-display tracking-widest text-primary">PROTOCOL: T3</div>
        <div className="text-muted-foreground text-center max-w-md">
          Challenge another player in real-time Tic-Tac-Toe. First to align three symbols wins.
        </div>
        <Button
          onClick={findGame}
          className="bg-primary/20 border border-primary text-primary hover:bg-primary/30 px-8 py-6 text-lg"
          data-testid="button-find-game"
        >
          <Users className="w-5 h-5 mr-3" /> FIND OPPONENT
        </Button>
      </div>
    );
  }

  if (mode === "finding") {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 gap-6">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <div className="text-xl font-display tracking-widest text-primary">SEARCHING FOR OPPONENT...</div>
        <div className="text-sm text-muted-foreground">Waiting for another player to join</div>
        <Button onClick={leaveGame} variant="outline" className="mt-4" data-testid="button-cancel-search">
          CANCEL
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full p-6">
      <div className="mb-6 flex items-center justify-between w-full max-w-md">
        <div className="text-xl font-display tracking-widest text-primary">PROTOCOL: T3</div>
        <div className="text-sm font-mono text-muted-foreground">
          {winner ? "COMPLETE" : isMyTurn ? "YOUR TURN" : "OPPONENT'S TURN"}
        </div>
      </div>

      <div className="mb-4 flex justify-center gap-8 text-sm font-ui">
        <div className={`flex items-center gap-2 ${mySymbol === "X" ? "text-primary" : "text-muted-foreground"}`}>
          <X className="w-4 h-4" /> You {mySymbol === "X" && "(X)"}
        </div>
        <div className={`flex items-center gap-2 ${mySymbol === "O" ? "text-accent" : "text-muted-foreground"}`}>
          <Circle className="w-4 h-4" /> {opponent?.username || "???"} {mySymbol === "O" && "(O)"}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 p-4 bg-black/40 border border-primary/20 backdrop-blur-sm rounded-none relative">
        <div className="absolute -top-1 -left-1 w-4 h-4 border-t border-l border-primary" />
        <div className="absolute -top-1 -right-1 w-4 h-4 border-t border-r border-primary" />
        <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b border-l border-primary" />
        <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b border-r border-primary" />

        {board.map((cell, i) => (
          <motion.button
            key={i}
            whileHover={!cell && isMyTurn && !winner ? { backgroundColor: "rgba(0, 217, 249, 0.1)" } : {}}
            whileTap={!cell && isMyTurn && !winner ? { scale: 0.95 } : {}}
            onClick={() => handleClick(i)}
            disabled={!!cell || !isMyTurn || !!winner}
            className={`w-24 h-24 flex items-center justify-center border border-primary/10 bg-background/50 transition-colors
              ${!cell && isMyTurn && !winner ? "hover:border-primary/50 cursor-pointer" : "cursor-default"}`}
            data-testid={`cell-${i}`}
          >
            {cell === "X" && (
              <motion.div initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}>
                <X className="w-12 h-12 text-primary" strokeWidth={1.5} />
              </motion.div>
            )}
            {cell === "O" && (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                <Circle className="w-10 h-10 text-accent" strokeWidth={1.5} />
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>

      <div className="mt-8 h-16 flex flex-col items-center gap-2">
        {winner && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4"
          >
            <span className="text-lg font-ui text-primary">
              {winner === "draw" ? "STALEMATE" : `WINNER: ${winner}`}
            </span>
            <div className="flex gap-2">
              {rematchRequested ? (
                <Button onClick={acceptRematch} className="bg-primary/20 border border-primary text-primary" data-testid="button-accept-rematch">
                  ACCEPT REMATCH
                </Button>
              ) : (
                <Button onClick={requestRematch} variant="outline" className="border-primary/50 hover:bg-primary/10 text-primary" data-testid="button-request-rematch">
                  <RefreshCw className="w-4 h-4 mr-2" /> REQUEST REMATCH
                </Button>
              )}
              <Button onClick={leaveGame} variant="outline" data-testid="button-leave-game">LEAVE</Button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
