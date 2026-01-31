import { useState, useEffect } from "react";
import { socket } from "@/lib/socket";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Target, Crosshair, Ship } from "lucide-react";

interface BattleshipProps {
  onBack: () => void;
}

export default function Battleship({ onBack }: BattleshipProps) {
  const [gameState, setGameState] = useState<any>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("INITIALIZING...");
  const [myBoard] = useState<(string | null)[][]>(Array(10).fill(null).map(() => Array(10).fill(null)));
  const [opponentBoard] = useState<(string | null)[][]>(Array(10).fill(null).map(() => Array(10).fill(null)));

  useEffect(() => {
    socket.emit("find_game", "battleship");

    const onWaiting = (data: any) => {
      setRoomId(data.roomId);
      setStatus("WAITING FOR TARGET...");
    };

    const onStarted = (data: any) => {
      setRoomId(data.roomId);
      setGameState(data.state);
      setStatus("PLACEMENT PHASE");
    };

    const onUpdate = (data: any) => {
      setGameState(data.state);
      if (data.state.phase === "battle") {
        setStatus(data.state.currentTurn === socket.id ? "YOUR TURN" : "OPPONENT TURN");
      }
    };

    socket.on("waiting_for_opponent", onWaiting);
    socket.on("game_started", onStarted);
    socket.on("game_update", onUpdate);

    return () => {
      socket.off("waiting_for_opponent", onWaiting);
      socket.off("game_started", onStarted);
      socket.off("game_update", onUpdate);
    };
  }, []);

  const handleCellClick = (r: number, c: number) => {
    if (!gameState || gameState.phase !== "battle" || gameState.currentTurn !== socket.id) return;
    socket.emit("game_move", { roomId, move: { row: r, col: c } });
  };

  return (
    <div className="flex flex-col h-full p-6 font-ui overflow-y-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-display tracking-tighter text-primary flex items-center gap-3">
            <Target className="w-6 h-6" /> BATTLESHIP_SIM_v1.0
          </h2>
          <p className="text-xs text-muted-foreground font-mono mt-1">STATUS: {status}</p>
        </div>
        <Button variant="outline" onClick={onBack} className="rounded-none border-primary/20 hover:border-primary">
          TERMINATE_SIM
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 flex-1 items-center">
        <div className="flex flex-col items-center gap-4">
          <h3 className="text-sm font-mono text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <Ship className="w-4 h-4" /> DEFENSE_GRID
          </h3>
          <div className="grid grid-cols-10 gap-1 bg-primary/5 p-2 border border-primary/20">
            {myBoard.map((row, r) => row.map((cell, c) => (
              <div key={`${r}-${c}`} className="w-6 h-6 md:w-8 md:h-8 border border-primary/10 flex items-center justify-center text-[10px] font-mono">
                {cell}
              </div>
            )))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-4">
          <h3 className="text-sm font-mono text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <Crosshair className="w-4 h-4" /> ATTACK_VECTOR
          </h3>
          <div className="grid grid-cols-10 gap-1 bg-accent/5 p-2 border border-accent/20">
            {opponentBoard.map((row, r) => row.map((cell, c) => (
              <div 
                key={`${r}-${c}`} 
                onClick={() => handleCellClick(r, c)}
                className={`w-6 h-6 md:w-8 md:h-8 border border-accent/10 flex items-center justify-center cursor-pointer hover:bg-accent/20 transition-colors text-[10px] font-mono ${gameState?.currentTurn === socket.id ? 'animate-pulse' : ''}`}
              >
                {cell}
              </div>
            )))}
          </div>
        </div>
      </div>
    </div>
  );
}
