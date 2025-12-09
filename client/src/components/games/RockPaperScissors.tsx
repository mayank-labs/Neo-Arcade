import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Hand, Scissors, Scroll, RefreshCw, Trophy } from "lucide-react";

type Choice = "rock" | "paper" | "scissors" | null;
type Result = "win" | "lose" | "draw" | null;

export default function RockPaperScissors() {
  const [playerChoice, setPlayerChoice] = useState<Choice>(null);
  const [computerChoice, setComputerChoice] = useState<Choice>(null);
  const [result, setResult] = useState<Result>(null);
  const [score, setScore] = useState({ player: 0, computer: 0 });
  const [isAnimating, setIsAnimating] = useState(false);

  const choices = [
    { id: "rock", icon: Hand, label: "ROCK" },
    { id: "paper", icon: Scroll, label: "PAPER" },
    { id: "scissors", icon: Scissors, label: "SCISSORS" },
  ];

  const play = (choice: "rock" | "paper" | "scissors") => {
    if (isAnimating) return;
    
    setIsAnimating(true);
    setPlayerChoice(choice);
    setComputerChoice(null);
    setResult(null);

    // Simulate computer "thinking"
    setTimeout(() => {
      const randomChoice = choices[Math.floor(Math.random() * choices.length)].id as Choice;
      setComputerChoice(randomChoice);
      
      let gameResult: Result = "draw";
      if (choice === randomChoice) {
        gameResult = "draw";
      } else if (
        (choice === "rock" && randomChoice === "scissors") ||
        (choice === "paper" && randomChoice === "rock") ||
        (choice === "scissors" && randomChoice === "paper")
      ) {
        gameResult = "win";
        setScore(s => ({ ...s, player: s.player + 1 }));
      } else {
        gameResult = "lose";
        setScore(s => ({ ...s, computer: s.computer + 1 }));
      }
      
      setResult(gameResult);
      setIsAnimating(false);
    }, 1000);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 w-full max-w-2xl mx-auto">
      <div className="mb-8 flex items-center justify-between w-full">
        <div className="text-xl font-display tracking-widest text-primary">
          PROTOCOL: RPS
        </div>
        <div className="flex gap-6 font-mono text-sm">
          <div className="flex flex-col items-center">
            <span className="text-muted-foreground text-[10px] uppercase">Player</span>
            <span className="text-primary text-xl font-bold">{score.player}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-muted-foreground text-[10px] uppercase">CPU</span>
            <span className="text-destructive text-xl font-bold">{score.computer}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-center items-center gap-12 mb-12 w-full">
        {/* Player Side */}
        <div className="relative">
           <div className={`w-32 h-32 flex items-center justify-center border-2 ${result === 'win' ? 'border-primary bg-primary/10' : 'border-border bg-black/20'} transition-all duration-300`}>
             {playerChoice ? (
               <motion.div
                 initial={{ scale: 0 }}
                 animate={{ scale: 1 }}
                 key={playerChoice}
               >
                 {(() => {
                    const Icon = choices.find(c => c.id === playerChoice)?.icon || Hand;
                    return <Icon className="w-16 h-16 text-primary" strokeWidth={1.5} />;
                 })()}
               </motion.div>
             ) : (
               <span className="text-xs font-mono text-muted-foreground animate-pulse">AWAITING INPUT</span>
             )}
           </div>
           <div className="text-center mt-2 font-ui text-xs tracking-widest text-muted-foreground">UNIT_01</div>
        </div>

        <div className="font-display text-2xl text-muted-foreground">VS</div>

        {/* CPU Side */}
        <div className="relative">
           <div className={`w-32 h-32 flex items-center justify-center border-2 ${result === 'lose' ? 'border-destructive bg-destructive/10' : 'border-border bg-black/20'} transition-all duration-300`}>
             {computerChoice ? (
               <motion.div
                 initial={{ scale: 0 }}
                 animate={{ scale: 1 }}
                 key={computerChoice}
               >
                 {(() => {
                    const Icon = choices.find(c => c.id === computerChoice)?.icon || Hand;
                    return <Icon className="w-16 h-16 text-destructive" strokeWidth={1.5} />;
                 })()}
               </motion.div>
             ) : (
               <div className="w-full h-full flex items-center justify-center">
                  {isAnimating ? (
                    <RefreshCw className="w-8 h-8 text-muted-foreground animate-spin" />
                  ) : (
                    <span className="text-xs font-mono text-muted-foreground">CPU_IDLE</span>
                  )}
               </div>
             )}
           </div>
           <div className="text-center mt-2 font-ui text-xs tracking-widest text-muted-foreground">UNIT_CPU</div>
        </div>
      </div>

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-2xl font-display tracking-widest"
        >
          {result === "win" && <span className="text-primary">VICTORY</span>}
          {result === "lose" && <span className="text-destructive">DEFEAT</span>}
          {result === "draw" && <span className="text-muted-foreground">STALEMATE</span>}
        </motion.div>
      )}

      <div className="grid grid-cols-3 gap-4 w-full max-w-md">
        {choices.map((choice) => (
          <Button
            key={choice.id}
            onClick={() => play(choice.id as any)}
            disabled={isAnimating}
            variant="outline"
            className="h-16 flex flex-col gap-1 rounded-none border-primary/20 hover:border-primary hover:bg-primary/10 transition-all"
          >
            <choice.icon className="w-5 h-5" />
            <span className="text-[10px] font-ui tracking-widest">{choice.label}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
