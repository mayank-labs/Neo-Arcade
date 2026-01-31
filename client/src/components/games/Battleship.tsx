import { useState, useEffect } from "react";
import { socket } from "@/lib/socket";
import { Button } from "@/components/ui/button";
import { Target, Crosshair, Ship } from "lucide-react";

interface BattleshipProps {
  onBack: () => void;
}

export default function Battleship({ onBack }: BattleshipProps) {
  const [gameState, setGameState] = useState<any>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("INITIALIZING...");
  const [myBoard, setMyBoard] = useState<(string | null)[][]>(Array(10).fill(null).map(() => Array(10).fill(null)));
  const [opponentBoard, setOpponentBoard] = useState<(string | null)[][]>(Array(10).fill(null).map(() => Array(10).fill(null)));
  const [placementDone, setPlacementDone] = useState(false);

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
        setMyBoard(data.state.boards[socket.id]);
        const otherId = Object.keys(data.state.boards).find(id => id !== socket.id);
        if (otherId) {
          const masked = data.state.boards[otherId].map((row: any[]) => 
            row.map(cell => (cell === "hit" || cell === "miss") ? cell : null)
          );
          setOpponentBoard(masked);
        }
      } else if (data.state.phase === "placement") {
        setMyBoard(data.state.boards[socket.id]);
      }
      if (data.state.winner) setStatus(`VICTORY: ${data.state.winner}`);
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

  const handleCellClick = (r: number, c: number, type: 'my' | 'opponent') => {
    if (!gameState) return;
    if (gameState.phase === "placement" && type === 'my' && !placementDone) {
      const newBoard = [...myBoard.map(row => [...row])];
      if (newBoard[r][c] === "ship") newBoard[r][c] = null;
      else if (newBoard.flat().filter(x => x === "ship").length < 5) newBoard[r][c] = "ship";
      setMyBoard(newBoard);
    } else if (gameState.phase === "battle" && type === 'opponent' && gameState.currentTurn === socket.id) {
      socket.emit("game_move", { roomId, move: { row: r, col: c } });
    }
  };

  const confirmPlacement = () => {
    const positions: [number, number][] = [];
    myBoard.forEach((row, r) => row.forEach((cell, c) => {
      if (cell === "ship") positions.push([r, c]);
    }));
    if (positions.length === 5) {
      socket.emit("game_move", { roomId, move: { positions } });
      setPlacementDone(true);
      setStatus("WAITING FOR OPPONENT...");
    }
  };

  return (
    <div className="flex flex-col h-full p-6 font-ui overflow-y-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-display text-primary flex items-center gap-3"><Target className="w-6 h-6" /> BATTLESHIP_SIM</h2>
          <p className="text-xs text-muted-foreground font-mono mt-1">STATUS: {status}</p>
        </div>
        <Button variant="outline" onClick={onBack} className="rounded-none border-primary/20">EXIT</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 flex-1">
        <div className="flex flex-col items-center gap-4">
          <h3 className="text-sm font-mono text-muted-foreground uppercase flex items-center gap-2"><Ship className="w-4 h-4" /> DEFENSE_GRID</h3>
          <div className="grid grid-cols-10 gap-1 bg-primary/5 p-2 border border-primary/20">
            {myBoard.map((row, r) => row.map((cell, c) => (
              <div key={`${r}-${c}`} onClick={() => handleCellClick(r, c, 'my')} className={`w-6 h-6 md:w-8 md:h-8 border border-primary/10 flex items-center justify-center text-[10px] font-mono cursor-pointer ${cell === 'ship' ? 'bg-primary/40' : ''} ${cell === 'hit' ? 'bg-red-500/40' : ''} ${cell === 'miss' ? 'bg-white/10' : ''}`}>
                {cell === 'hit' ? 'X' : cell === 'miss' ? 'O' : ''}
              </div>
            )))}
          </div>
          {gameState?.phase === "placement" && !placementDone && <Button onClick={confirmPlacement} className="mt-4 rounded-none bg-primary text-primary-foreground">CONFIRM_POSITIONS [5/5]</Button>}
        </div>

        <div className="flex flex-col items-center gap-4">
          <h3 className="text-sm font-mono text-muted-foreground uppercase flex items-center gap-2"><Crosshair className="w-4 h-4" /> ATTACK_VECTOR</h3>
          <div className="grid grid-cols-10 gap-1 bg-accent/5 p-2 border border-accent/20">
            {opponentBoard.map((row, r) => row.map((cell, c) => (
              <div key={`${r}-${c}`} onClick={() => handleCellClick(r, c, 'opponent')} className={`w-6 h-6 md:w-8 md:h-8 border border-accent/10 flex items-center justify-center cursor-pointer ${cell === 'hit' ? 'bg-red-500/40' : ''} ${cell === 'miss' ? 'bg-white/10' : ''}`}>
                {cell === 'hit' ? 'X' : cell === 'miss' ? 'O' : ''}
              </div>
            )))}
          </div>
        </div>
      </div>
    </div>
  );
}
