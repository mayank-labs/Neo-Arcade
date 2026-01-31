import { useState, useEffect, useRef, useCallback } from "react";
import AppShell from "@/components/layout/AppShell";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import { Send, Gamepad2, Hash, Zap, ArrowRight, MonitorPlay, Shield, Trophy, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import TicTacToe from "@/components/games/TicTacToe";
import RockPaperScissors from "@/components/games/RockPaperScissors";
import PixelWall from "@/components/games/PixelWall";
import Battleship from "@/components/games/Battleship";
import { socket, generateUsername } from "@/lib/socket";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface Message {
  id?: string;
  user: string;
  text: string;
  time: string;
  type: "system" | "user" | "bot";
  channel?: string;
}

interface ConnectedUser {
  id: string;
  username: string;
  joinedAt: number;
  level?: number;
  xp?: number;
  rank?: string;
  status?: string;
  wins?: number;
  gamesPlayed?: number;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("chat");
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [username] = useState(() => generateUsername());
  const [connectedUsers, setConnectedUsers] = useState<ConnectedUser[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [userProfile, setUserProfile] = useState<ConnectedUser | null>(null);

  const [activeChannel, setActiveChannel] = useState("command-ops");
  const [messages, setMessages] = useState<{ [key: string]: Message[] }>({
    "command-ops": [],
    "tactical-arena": [],
    "engineering": [],
    "broadcast": []
  });

  const [games] = useState([
    { id: "tictactoe", name: "Tic Tac Toe", players: 124, status: "Active", type: "Strategy" },
    { id: "rps", name: "Rock Paper Scissors", players: 56, status: "Waiting", type: "Chance" },
    { id: "pixel", name: "Pixel Wall", players: 890, status: "Live", type: "Creative" },
    { id: "battleship", name: "Battleship SIM", players: 234, status: "Tactical", type: "Simulation" },
  ]);

  useEffect(() => {
    socket.on("connect", () => {
      setIsConnected(true);
      socket.emit("join_chat", username);
    });

    socket.on("chat_history", (history: { [key: string]: Message[] }) => {
      setMessages(history);
    });

    socket.on("new_message", (message: Message & { channel: string }) => {
      setMessages(prev => ({
        ...prev,
        [message.channel]: [...(prev[message.channel] || []), message]
      }));
    });

    socket.on("user_joined", (message: Message & { channel?: string }) => {
      const channel = message.channel || "command-ops";
      setMessages(prev => ({
        ...prev,
        [channel]: [...(prev[channel] || []), message]
      }));
    });

    socket.on("user_left", (message: Message & { channel?: string }) => {
      const channel = message.channel || "command-ops";
      setMessages(prev => ({
        ...prev,
        [channel]: [...(prev[channel] || []), message]
      }));
    });

    socket.on("user_list", (users: ConnectedUser[]) => {
      setConnectedUsers(users);
      const me = users.find(u => u.username === username);
      if (me) setUserProfile(me);
    });

    socket.on("user_typing", (typing: string[]) => {
      setTypingUsers(typing.filter(u => u !== username));
    });

    return () => {
      socket.off("connect");
      socket.off("chat_history");
      socket.off("new_message");
      socket.off("user_joined");
      socket.off("user_left");
      socket.off("user_list");
      socket.off("user_typing");
    };
  }, [username]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeTab, activeChannel]);

  const handleSendMessage = useCallback(() => {
    if (!inputText.trim()) return;
    socket.emit("send_message", { text: inputText, channel: activeChannel });
    socket.emit("typing_stop");
    setInputText("");
  }, [inputText, activeChannel]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    socket.emit("typing_start");
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing_stop");
    }, 2000);
  }, []);

  return (
    <AppShell>
      <div className="h-16 border-b border-primary/20 bg-black/40 flex items-center px-6 justify-between backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Avatar className="h-10 w-10 rounded-none border border-primary/40">
            <AvatarImage src={`https://api.dicebear.com/7.x/bottts/svg?seed=${username}`} />
            <AvatarFallback>{username[0]}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm tracking-wider text-primary">{username}</span>
              <Badge variant="outline" className="text-[9px] h-4 rounded-none border-primary/40 text-primary uppercase font-mono tracking-tighter">LVL_{userProfile?.level || 1}</Badge>
            </div>
            <div className="flex items-center gap-2 mt-0.5 w-32">
              <Progress value={((userProfile?.xp || 0) / 1000) * 100} className="h-1 rounded-none bg-primary/10" />
              <span className="text-[8px] font-mono text-muted-foreground whitespace-nowrap">{userProfile?.xp || 0} / 1000 XP</span>
            </div>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <div className="flex flex-col items-center">
            <span className="text-[9px] uppercase text-muted-foreground tracking-widest mb-0.5">Rank</span>
            <span className="text-xs font-mono text-accent flex items-center gap-1.5"><Shield className="w-3 h-3" /> {userProfile?.rank || "RECRUIT"}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] uppercase text-muted-foreground tracking-widest mb-0.5">Wins</span>
            <span className="text-xs font-mono text-primary flex items-center gap-1.5"><Trophy className="w-3 h-3" /> {userProfile?.wins || 0}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-64px)] gap-0 lg:gap-6 p-0 lg:p-6">
        <div className="hidden lg:flex flex-col col-span-3 gap-6">
          <Card className="glass-panel p-4 rounded-none border-l-2 border-l-primary h-full">
            <div className="mb-6">
              <h2 className="text-xs uppercase text-muted-foreground tracking-widest mb-4">Modules</h2>
              <div className="space-y-2">
                <Button variant={activeTab === "chat" ? "secondary" : "ghost"} className="w-full justify-start rounded-none h-12 uppercase tracking-wide border border-transparent hover:border-primary/20 transition-all" onClick={() => { setActiveTab("chat"); setSelectedGame(null); }}>
                  <Hash className="mr-3 h-4 w-4 text-primary" /> Command Feed
                </Button>
                {activeTab === "chat" && (
                  <div className="pl-6 space-y-1 mb-4">
                    {["command-ops", "tactical-arena", "engineering", "broadcast"].map(channel => (
                      <Button key={channel} variant="ghost" size="sm" className={`w-full justify-start rounded-none h-8 text-[10px] uppercase tracking-tighter ${activeChannel === channel ? 'text-primary bg-primary/10' : 'text-muted-foreground'}`} onClick={() => setActiveChannel(channel)}># {channel}</Button>
                    ))}
                  </div>
                )}
                <Button variant={activeTab === "games" ? "secondary" : "ghost"} className="w-full justify-start rounded-none h-12 uppercase tracking-wide border border-transparent hover:border-primary/20 transition-all" onClick={() => setActiveTab("games")}>
                  <Gamepad2 className="mr-3 h-4 w-4 text-accent" /> Simulations
                </Button>
              </div>
            </div>
            <Separator className="bg-border/50 mb-6" />
            <div>
              <h2 className="text-xs uppercase text-muted-foreground tracking-widest mb-4">Active Nodes ({connectedUsers.length})</h2>
              <ScrollArea className="h-[300px] pr-4">
                {connectedUsers.map((user, i) => (
                  <div key={user.id} className="flex items-center gap-3 py-2 group cursor-pointer hover:bg-white/5 px-2 transition-colors">
                    <div className="w-8 h-8 bg-secondary border border-border group-hover:border-primary flex items-center justify-center relative">
                      <span className="text-xs font-bold text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                    </div>
                    <div>
                      <div className={`text-sm font-medium ${user.username === username ? 'text-primary' : 'text-foreground'}`}>{user.username}</div>
                      <div className="text-[10px] text-muted-foreground font-mono">{typingUsers.includes(user.username) ? 'TYPING...' : 'ONLINE'}</div>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            </div>
          </Card>
        </div>

        <div className="col-span-1 lg:col-span-9 flex flex-col h-full gap-6 overflow-hidden">
          <Card className="glass-panel flex-1 rounded-none border border-border/50 relative overflow-hidden flex flex-col">
            <div className="p-4 border-b border-border/40 flex justify-between items-center bg-black/20">
              <div className="flex items-center gap-2">
                <span className="font-display tracking-wider text-sm uppercase">
                  {activeTab === "chat" ? `CHANNEL // ${activeChannel}` : selectedGame ? `SIMULATION // ${selectedGame}` : "SIMULATION_SELECT"}
                </span>
              </div>
            </div>

            <div className="flex-1 relative overflow-hidden flex flex-col">
              <AnimatePresence mode="wait">
                {activeTab === "chat" && (
                  <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col h-full">
                    <ScrollArea className="flex-1 p-6">
                      <div className="space-y-6">
                        {(messages[activeChannel] || []).map((msg, i) => (
                          <div key={i} className="flex gap-4">
                            <div className="w-12 pt-1 text-xs font-mono text-muted-foreground text-right shrink-0">{msg.time}</div>
                            <div className="flex-1">
                              <span className="text-sm font-bold text-primary mr-3">{msg.user}</span>
                              <p className="text-sm text-foreground/90 inline">{msg.text}</p>
                            </div>
                          </div>
                        ))}
                        <div ref={scrollRef} />
                      </div>
                    </ScrollArea>
                    <div className="p-4 bg-background/40 border-t border-border/40">
                      <div className="flex gap-4">
                        <Input className="bg-background/50 border-border/50 h-12 rounded-none" placeholder="ENTER MESSAGE..." value={inputText} onChange={handleInputChange} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                        <Button className="h-12 w-12 rounded-none bg-primary" onClick={handleSendMessage}><Send className="h-5 w-5" /></Button>
                      </div>
                    </div>
                  </motion.div>
                )}
                {activeTab === "games" && !selectedGame && (
                  <motion.div key="games-list" className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {games.map(game => (
                      <div key={game.id} onClick={() => setSelectedGame(game.id)} className="h-48 bg-black/40 border border-border hover:border-primary transition-all cursor-pointer p-6 flex flex-col">
                        <div className="flex justify-between items-start mb-4">
                          <Gamepad2 className="w-6 h-6 text-primary" />
                          <span className="text-[10px] uppercase tracking-widest text-muted-foreground border border-border px-2 py-1">{game.type}</span>
                        </div>
                        <h3 className="text-xl font-display text-foreground mt-auto">{game.name}</h3>
                      </div>
                    ))}
                  </motion.div>
                )}
                {activeTab === "games" && selectedGame === "battleship" && <Battleship onBack={() => setSelectedGame(null)} />}
                {activeTab === "games" && selectedGame === "tictactoe" && <TicTacToe onBack={() => setSelectedGame(null)} />}
                {activeTab === "games" && selectedGame === "rps" && <RockPaperScissors onBack={() => setSelectedGame(null)} />}
                {activeTab === "games" && selectedGame === "pixel" && <PixelWall onBack={() => setSelectedGame(null)} />}
              </AnimatePresence>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
