import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Hand, Scissors, Scroll, RefreshCw, Users, Loader2 } from "lucide-react";
import { socket } from "@/lib/socket";

type Choice = "rock" | "paper" | "scissors" | null;
type GameMode = "menu" | "finding" | "playing";

interface Player {
  id: string;
  username: string;
}

export default function RockPaperScissors() {
  const [mode, setMode] = useState<GameMode>("menu");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [myChoice, setMyChoice] = useState<Choice>(null);
  const [opponentChose, setOpponentChose] = useState(false);
  const [scores, setScores] = useState<{ [id: string]: number }>({});
  const [round, setRound] = useState(1);
  const [roundResult, setRoundResult] = useState<{ winner: string | null; message: string; choices: { [id: string]: Choice } } | null>(null);
  const [rematchRequested, setRematchRequested] = useState(false);
  const [opponentLeft, setOpponentLeft] = useState(false);

  const choices = [
    { id: "rock", icon: Hand, label: "ROCK" },
    { id: "paper", icon: Scroll, label: "PAPER" },
    { id: "scissors", icon: Scissors, label: "SCISSORS" },
  ] as const;

  useEffect(() => {
    const handleGameStarted = (data: { roomId: string; players: Player[]; state: any }) => {
      setRoomId(data.roomId);
      setPlayers(data.players);
      setScores({});
      setRound(1);
      setRoundResult(null);
      setMyChoice(null);
      setOpponentChose(false);
      setRematchRequested(false);
      setOpponentLeft(false);
      setMode("playing");
    };

    const handleWaiting = (data: { roomId: string }) => {
      setRoomId(data.roomId);
      setMode("finding");
    };

    const handleOpponentChose = () => {
      setOpponentChose(true);
    };

    const handleRoundResult = (data: {
      roomId: string;
      choices: { [id: string]: Choice };
      scores: { [id: string]: number };
      round: number;
      result: { winner: string | null; message: string };
      players: Player[];
    }) => {
      setScores(data.scores);
      setRound(data.round);
      setRoundResult({ ...data.result, choices: data.choices });
      
      setTimeout(() => {
        setMyChoice(null);
        setOpponentChose(false);
        setRoundResult(null);
      }, 3000);
    };

    const handleOpponentLeft = () => {
      setOpponentLeft(true);
    };

    const handleRematchRequested = () => {
      setRematchRequested(true);
    };

    socket.on("game_started", handleGameStarted);
    socket.on("waiting_for_opponent", handleWaiting);
    socket.on("opponent_chose", handleOpponentChose);
    socket.on("rps_round_result", handleRoundResult);
    socket.on("opponent_left", handleOpponentLeft);
    socket.on("rematch_requested", handleRematchRequested);

    return () => {
      socket.off("game_started", handleGameStarted);
      socket.off("waiting_for_opponent", handleWaiting);
      socket.off("opponent_chose", handleOpponentChose);
      socket.off("rps_round_result", handleRoundResult);
      socket.off("opponent_left", handleOpponentLeft);
      socket.off("rematch_requested", handleRematchRequested);
    };
  }, []);

  const findGame = () => {
    socket.emit("find_game", "rps");
    setMode("finding");
  };

  const makeChoice = (choice: "rock" | "paper" | "scissors") => {
    if (!roomId || myChoice || roundResult) return;
    setMyChoice(choice);
    socket.emit("game_move", { roomId, move: { choice } });
  };

  const requestRematch = () => {
    if (roomId) socket.emit("rematch_request", roomId);
  };

  const acceptRematch = () => {
    if (roomId) socket.emit("rematch_accept", roomId);
  };

  const leaveGame = () => {
    if (roomId) socket.emit("leave_game", roomId);
    setMode("menu");
    setRoomId(null);
    setPlayers([]);
    setScores({});
    setRound(1);
  };

  const opponent = players.find(p => p.id !== socket.id);
  const myScore = scores[socket.id || ""] || 0;
  const opponentScore = opponent ? scores[opponent.id] || 0 : 0;

  if (mode === "menu") {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 gap-8">
        <div className="text-2xl font-display tracking-widest text-primary">PROTOCOL: RPS</div>
        <div className="text-muted-foreground text-center max-w-md">
          Challenge another player in real-time Rock Paper Scissors. Score points each round!
        </div>
        <Button
          onClick={findGame}
          className="bg-primary/20 border border-primary text-primary hover:bg-primary/30 px-8 py-6 text-lg"
          data-testid="button-find-rps-game"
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
        <Button onClick={leaveGame} variant="outline" className="mt-4" data-testid="button-cancel-rps-search">
          CANCEL
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 w-full max-w-2xl mx-auto">
      <div className="mb-8 flex items-center justify-between w-full">
        <div className="text-xl font-display tracking-widest text-primary">
          PROTOCOL: RPS
        </div>
        <div className="flex gap-6 font-mono text-sm">
          <div className="flex flex-col items-center">
            <span className="text-muted-foreground text-[10px] uppercase">You</span>
            <span className="text-primary text-xl font-bold">{myScore}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-muted-foreground text-[10px] uppercase">{opponent?.username || "???"}</span>
            <span className="text-destructive text-xl font-bold">{opponentScore}</span>
          </div>
        </div>
      </div>

      <div className="text-sm font-mono text-muted-foreground mb-4">ROUND {round}</div>

      {opponentLeft ? (
        <div className="flex flex-col items-center gap-4">
          <div className="text-xl text-destructive font-display">OPPONENT DISCONNECTED</div>
          <Button onClick={leaveGame} variant="outline" data-testid="button-leave-rps">LEAVE</Button>
        </div>
      ) : (
        <>
          <div className="flex justify-center items-center gap-12 mb-12 w-full">
            <div className="relative">
              <div className={`w-32 h-32 flex items-center justify-center border-2 ${roundResult?.winner === socket.id ? 'border-primary bg-primary/10' : 'border-border bg-black/20'} transition-all duration-300`}>
                {roundResult && myChoice ? (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} key={myChoice}>
                    {(() => {
                      const Icon = choices.find(c => c.id === myChoice)?.icon || Hand;
                      return <Icon className="w-16 h-16 text-primary" strokeWidth={1.5} />;
                    })()}
                  </motion.div>
                ) : myChoice ? (
                  <div className="text-xs font-mono text-primary animate-pulse">LOCKED IN</div>
                ) : (
                  <span className="text-xs font-mono text-muted-foreground animate-pulse">CHOOSE</span>
                )}
              </div>
              <div className="text-center mt-2 font-ui text-xs tracking-widest text-muted-foreground">YOU</div>
            </div>

            <div className="font-display text-2xl text-muted-foreground">VS</div>

            <div className="relative">
              <div className={`w-32 h-32 flex items-center justify-center border-2 ${roundResult?.winner === opponent?.id ? 'border-destructive bg-destructive/10' : 'border-border bg-black/20'} transition-all duration-300`}>
                {roundResult && opponent ? (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} key={roundResult.choices[opponent.id] || ""}>
                    {(() => {
                      const choice = roundResult.choices[opponent.id];
                      const Icon = choices.find(c => c.id === choice)?.icon || Hand;
                      return <Icon className="w-16 h-16 text-destructive" strokeWidth={1.5} />;
                    })()}
                  </motion.div>
                ) : opponentChose ? (
                  <div className="text-xs font-mono text-destructive animate-pulse">READY</div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <RefreshCw className="w-8 h-8 text-muted-foreground animate-spin" />
                  </div>
                )}
              </div>
              <div className="text-center mt-2 font-ui text-xs tracking-widest text-muted-foreground">{opponent?.username || "???"}</div>
            </div>
          </div>

          {roundResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 text-2xl font-display tracking-widest"
            >
              {roundResult.winner === socket.id && <span className="text-primary">VICTORY</span>}
              {roundResult.winner === opponent?.id && <span className="text-destructive">DEFEAT</span>}
              {!roundResult.winner && <span className="text-muted-foreground">DRAW</span>}
            </motion.div>
          )}

          {!roundResult && (
            <div className="grid grid-cols-3 gap-4 w-full max-w-md">
              {choices.map((choice) => (
                <Button
                  key={choice.id}
                  onClick={() => makeChoice(choice.id)}
                  disabled={!!myChoice}
                  variant="outline"
                  className={`h-16 flex flex-col gap-1 rounded-none border-primary/20 hover:border-primary hover:bg-primary/10 transition-all
                    ${myChoice === choice.id ? "border-primary bg-primary/20" : ""}`}
                  data-testid={`button-choice-${choice.id}`}
                >
                  <choice.icon className="w-5 h-5" />
                  <span className="text-[10px] font-ui tracking-widest">{choice.label}</span>
                </Button>
              ))}
            </div>
          )}
        </>
      )}

      <div className="mt-8">
        <Button onClick={leaveGame} variant="ghost" size="sm" className="text-muted-foreground" data-testid="button-quit-rps">
          QUIT MATCH
        </Button>
      </div>
    </div>
  );
}
