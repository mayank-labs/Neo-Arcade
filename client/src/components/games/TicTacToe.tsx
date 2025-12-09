import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RefreshCw, X, Circle } from "lucide-react";

export default function TicTacToe() {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [winner, setWinner] = useState<string | null>(null);

  const checkWinner = (squares: any[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a];
      }
    }
    return null;
  };

  const handleClick = (i: number) => {
    if (winner || board[i]) return;
    const newBoard = [...board];
    newBoard[i] = isXNext ? "X" : "O";
    setBoard(newBoard);
    setIsXNext(!isXNext);
    setWinner(checkWinner(newBoard));
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setWinner(null);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-6">
      <div className="mb-8 flex items-center justify-between w-full max-w-md">
        <div className="text-xl font-display tracking-widest text-primary">
          PROTOCOL: T3
        </div>
        <div className="text-sm font-mono text-muted-foreground">
          STATUS: {winner ? "COMPLETE" : "IN_PROGRESS"}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 p-4 bg-black/40 border border-primary/20 backdrop-blur-sm rounded-none relative">
        {/* Decorative corners */}
        <div className="absolute -top-1 -left-1 w-4 h-4 border-t border-l border-primary" />
        <div className="absolute -top-1 -right-1 w-4 h-4 border-t border-r border-primary" />
        <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b border-l border-primary" />
        <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b border-r border-primary" />

        {board.map((cell, i) => (
          <motion.button
            key={i}
            whileHover={{ backgroundColor: "rgba(var(--primary), 0.1)" }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleClick(i)}
            className="w-24 h-24 flex items-center justify-center border border-primary/10 bg-background/50 hover:border-primary/50 transition-colors"
          >
            {cell === "X" && (
              <motion.div
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
              >
                <X className="w-12 h-12 text-primary" strokeWidth={1.5} />
              </motion.div>
            )}
            {cell === "O" && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
              >
                <Circle className="w-10 h-10 text-accent" strokeWidth={1.5} />
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>

      <div className="mt-8 h-12">
        {winner && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-4"
          >
            <span className="text-lg font-ui text-primary">
              WINNER: <span className="font-bold">{winner}</span>
            </span>
            <Button onClick={resetGame} variant="outline" className="border-primary/50 hover:bg-primary/10 text-primary">
              <RefreshCw className="w-4 h-4 mr-2" /> REBOOT
            </Button>
          </motion.div>
        )}
        {!winner && board.every(Boolean) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
             <Button onClick={resetGame} variant="outline" className="border-muted-foreground hover:bg-white/5">
              <RefreshCw className="w-4 h-4 mr-2" /> STALEMATE DETECTED // RESET
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
