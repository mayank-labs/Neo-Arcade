import { useState, useEffect, useRef, useCallback } from "react";
import AppShell from "@/components/layout/AppShell";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import { Send, Users, Activity, Gamepad2, Hash, Zap, ArrowRight, MonitorPlay } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import TicTacToe from "@/components/games/TicTacToe";
import RockPaperScissors from "@/components/games/RockPaperScissors";
import PixelWall from "@/components/games/PixelWall";
import Battleship from "@/components/games/Battleship";
import { socket, generateUsername } from "@/lib/socket";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy, Star, Shield, Search } from "lucide-react";

interface UserProfile {
  id: string;
  username: string;
  level: number;
  xp: number;
  rank: string;
  status: string;
  wins: number;
  gamesPlayed: number;
}

export default function Home() {
  const [userProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState("chat");
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [username] = useState(() => generateUsername());
  const [connectedUsers, setConnectedUsers] = useState<ConnectedUser[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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
    });

    socket.on("user_typing", (typing: string[]) => {
      setTypingUsers(typing.filter(u => u !== username));
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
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
  }, [messages, activeTab]);

  const handleSendMessage = useCallback(() => {
    if (!inputText.trim()) return;
    
    socket.emit("send_message", { text: inputText, channel: activeChannel });
    socket.emit("typing_stop");
    setInputText("");
  }, [inputText, activeChannel]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    
    socket.emit("typing_start");
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing_stop");
    }, 2000);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <AppShell>
      {/* Top Profile Bar */}
      <div className="h-16 border-b border-primary/20 bg-black/40 flex items-center px-6 justify-between backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar className="h-10 w-10 rounded-none border border-primary/40">
              <AvatarImage src={`https://api.dicebear.com/7.x/bottts/svg?seed=${username}`} />
              <AvatarFallback>{username[0]}</AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-black rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm tracking-wider text-primary">{username}</span>
              <Badge variant="outline" className="text-[9px] h-4 px-1 rounded-none border-primary/40 text-primary uppercase font-mono tracking-tighter">LVL_{userProfile?.level || 1}</Badge>
            </div>
            <div className="flex items-center gap-2 mt-0.5 w-32">
              <Progress value={45} className="h-1 rounded-none bg-primary/10" />
              <span className="text-[8px] font-mono text-muted-foreground whitespace-nowrap">450 / 1000 XP</span>
            </div>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-ui uppercase text-muted-foreground tracking-widest mb-0.5">Rank</span>
            <span className="text-xs font-mono text-accent flex items-center gap-1.5"><Shield className="w-3 h-3" /> {userProfile?.rank || "RECRUIT"}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-ui uppercase text-muted-foreground tracking-widest mb-0.5">Wins</span>
            <span className="text-xs font-mono text-primary flex items-center gap-1.5"><Trophy className="w-3 h-3" /> {userProfile?.wins || 0}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-ui uppercase text-muted-foreground tracking-widest mb-0.5">Win_Rate</span>
            <span className="text-xs font-mono text-primary">0.0%</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex -space-x-1">
             {[1,2,3].map(i => (
               <div key={i} className="w-6 h-6 rounded-none border border-primary/20 bg-primary/5 flex items-center justify-center">
                 <Star className="w-3 h-3 text-primary/40" />
               </div>
             ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-64px)] gap-0 lg:gap-6 p-0 lg:p-6">
        
        {/* Left Panel - Navigation / Status */}
        <div className="hidden lg:flex flex-col col-span-3 gap-6">
          <Card className="glass-panel p-4 rounded-none border-l-2 border-l-primary h-full">
            <div className="mb-6">
              <h2 className="text-xs font-ui uppercase text-muted-foreground tracking-widest mb-4">Modules</h2>
              <div className="space-y-2">
                <Button 
                  variant={activeTab === "chat" ? "secondary" : "ghost"} 
                  className="w-full justify-start rounded-none h-12 font-ui uppercase tracking-wide border border-transparent hover:border-primary/20 transition-all"
                  onClick={() => { setActiveTab("chat"); setSelectedGame(null); }}
                >
                  <Hash className="mr-3 h-4 w-4 text-primary" /> Command Feed
                </Button>
                
                {activeTab === "chat" && (
                  <div className="pl-6 space-y-1 mb-4">
                    {["command-ops", "tactical-arena", "engineering", "broadcast"].map(channel => (
                      <Button
                        key={channel}
                        variant="ghost"
                        size="sm"
                        className={`w-full justify-start rounded-none h-8 text-[10px] uppercase tracking-tighter ${activeChannel === channel ? 'text-primary bg-primary/10' : 'text-muted-foreground'}`}
                        onClick={() => setActiveChannel(channel)}
                      >
                        # {channel}
                      </Button>
                    ))}
                  </div>
                )}
                <Button 
                  variant={activeTab === "games" ? "secondary" : "ghost"} 
                  className="w-full justify-start rounded-none h-12 font-ui uppercase tracking-wide border border-transparent hover:border-primary/20 transition-all"
                  onClick={() => setActiveTab("games")}
                >
                  <Gamepad2 className="mr-3 h-4 w-4 text-accent" /> Simulations
                </Button>
                <Button variant="ghost" className="w-full justify-start rounded-none h-12 font-ui uppercase tracking-wide border border-transparent hover:border-primary/20 transition-all">
                  <Activity className="mr-3 h-4 w-4" /> Network Stats
                </Button>
              </div>
            </div>

            <Separator className="bg-border/50 mb-6" />

            <div>
              <h2 className="text-xs font-ui uppercase text-muted-foreground tracking-widest mb-4">Active Nodes ({connectedUsers.length})</h2>
              <ScrollArea className="h-[300px] pr-4">
                {connectedUsers.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-4 text-center">
                    {isConnected ? "No other users online" : "Connecting..."}
                  </div>
                ) : (
                  connectedUsers.map((user, i) => (
                    <div key={user.id} className="flex items-center gap-3 py-2 group cursor-pointer hover:bg-white/5 px-2 transition-colors">
                      <div className="w-8 h-8 bg-secondary border border-border group-hover:border-primary transition-colors flex items-center justify-center relative">
                        <span className="text-xs font-bold text-muted-foreground group-hover:text-primary">{String(i + 1).padStart(2, '0')}</span>
                        <div className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full"></div>
                      </div>
                      <div>
                        <div className={`text-sm font-medium transition-colors ${user.username === username ? 'text-primary' : 'text-foreground group-hover:text-primary'}`}>
                          {user.username === username ? `${user.username} (You)` : user.username}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          {typingUsers.includes(user.username) ? 'TYPING...' : 'ONLINE'}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </ScrollArea>
            </div>
          </Card>
        </div>

        {/* Center Panel - Main Content */}
        <div className="col-span-1 lg:col-span-9 flex flex-col h-full gap-6">
          
          {/* Top Stats Bar */}
          <div className="grid grid-cols-4 gap-4">
            {["Uptime: 99.9%", "Latency: 24ms", "Nodes: 1,420", "Load: 12%"].map((stat, i) => (
              <Card key={i} className="glass-panel p-3 rounded-none flex items-center justify-between border-t-2 border-t-transparent hover:border-t-primary transition-all group">
                <span className="text-[10px] font-ui uppercase text-muted-foreground tracking-widest">Sys_Stat_0{i+1}</span>
                <span className="text-sm font-mono text-primary group-hover:text-accent transition-colors">{stat}</span>
              </Card>
            ))}
          </div>

          {/* Main Display Area */}
          <Card className="glass-panel flex-1 rounded-none border border-border/50 relative overflow-hidden flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>
            
            {/* Header of the Main Panel */}
            <div className="p-4 border-b border-border/40 flex justify-between items-center bg-black/20">
              <div className="flex items-center gap-2">
                {activeTab === "chat" ? <Hash className="h-4 w-4 text-primary" /> : <Gamepad2 className="h-4 w-4 text-accent" />}
                <span className="font-display tracking-wider text-sm uppercase">
                  {activeTab === "chat" ? `CHANNEL // ${activeChannel.replace('-', '_')}` : selectedGame ? `SIMULATION // ${selectedGame.toUpperCase()}` : "SIMULATION_SELECT"}
                </span>
              </div>
              <div className="flex gap-2 items-center">
                <div className={`h-2 w-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className={`text-xs font-mono ${isConnected ? 'text-green-500' : 'text-red-500'}`}>
                  {isConnected ? 'CONNECTED' : 'OFFLINE'}
                </span>
              </div>
            </div>

            <div className="flex-1 relative overflow-hidden flex flex-col">
              <AnimatePresence mode="wait">
                {activeTab === "chat" && (
                  <motion.div 
                    key="chat"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col h-full"
                  >
                    {/* Chat Area */}
                    <ScrollArea className="flex-1 p-6">
                      <div className="space-y-6">
                        {(messages[activeChannel] || []).map((msg, i) => (
                          <div 
                            key={i} 
                            className={`flex gap-4 ${msg.type === 'system' ? 'opacity-70' : ''}`}
                          >
                            <div className="w-12 pt-1 text-xs font-mono text-muted-foreground text-right shrink-0">{msg.time}</div>
                            <div className="flex-1">
                              <div className="flex items-baseline gap-3 mb-1">
                                <span className={`text-sm font-bold tracking-wide ${msg.type === 'system' ? 'text-accent' : msg.user === 'You' ? 'text-white' : 'text-primary'}`}>
                                  {msg.type === 'system' ? `[${msg.user}]` : msg.user}
                                </span>
                              </div>
                              <p className={`text-sm leading-relaxed font-ui ${msg.type === 'system' ? 'text-muted-foreground italic' : 'text-foreground/90'}`}>
                                {msg.text}
                              </p>
                            </div>
                          </div>
                        ))}
                        <div ref={scrollRef} />
                      </div>
                    </ScrollArea>

                    {/* Input Area */}
                    <div className="p-4 bg-background/40 border-t border-border/40 backdrop-blur-sm">
                      {typingUsers.length > 0 && (
                        <div className="text-xs text-muted-foreground mb-2 font-mono animate-pulse">
                          {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
                        </div>
                      )}
                      <div className="flex gap-4">
                        <Input 
                          className="bg-background/50 border-border/50 focus-visible:ring-primary font-ui tracking-wide h-12 rounded-none" 
                          placeholder={`[${username}] ENTER MESSAGE...`}
                          value={inputText}
                          onChange={handleInputChange}
                          onKeyDown={handleKeyDown}
                          data-testid="input-chat-message"
                        />
                        <Button 
                          className="h-12 w-12 rounded-none bg-primary text-primary-foreground hover:bg-primary/90"
                          onClick={handleSendMessage}
                          data-testid="button-send-message"
                        >
                          <Send className="h-5 w-5" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === "games" && !selectedGame && (
                  <motion.div
                    key="games-list"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                  >
                    {games.map((game) => (
                      <div 
                        key={game.id}
                        onClick={() => setSelectedGame(game.id)}
                        className="group relative h-48 bg-black/40 border border-border hover:border-primary transition-all cursor-pointer overflow-hidden flex flex-col p-6"
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        
                        <div className="relative z-10 flex justify-between items-start mb-4">
                          <div className="p-2 bg-primary/10 rounded-none border border-primary/20">
                            {game.id === 'pixel' ? <MonitorPlay className="w-6 h-6 text-primary" /> : <Gamepad2 className="w-6 h-6 text-primary" />}
                          </div>
                          <span className="text-[10px] uppercase tracking-widest text-muted-foreground border border-border px-2 py-1">{game.type}</span>
                        </div>
                        
                        <div className="relative z-10 mt-auto">
                          <h3 className="text-xl font-display text-foreground group-hover:text-primary transition-colors">{game.name}</h3>
                          <div className="flex justify-between items-center mt-2">
                            <span className="text-xs font-mono text-muted-foreground">{game.players} Active</span>
                            <ArrowRight className="w-4 h-4 text-primary opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}

                {activeTab === "games" && selectedGame === "tictactoe" && (
                  <motion.div
                    key="game-tictactoe"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    className="h-full"
                  >
                    <div className="absolute top-4 left-4 z-10">
                      <Button variant="outline" size="sm" onClick={() => setSelectedGame(null)} className="rounded-none border-border hover:border-primary text-xs">
                        &larr; BACK TO MENU
                      </Button>
                    </div>
                    <TicTacToe />
                  </motion.div>
                )}

                {activeTab === "games" && selectedGame === "rps" && (
                  <motion.div
                    key="game-rps"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    className="h-full"
                  >
                    <div className="absolute top-4 left-4 z-10">
                      <Button variant="outline" size="sm" onClick={() => setSelectedGame(null)} className="rounded-none border-border hover:border-primary text-xs">
                        &larr; BACK TO MENU
                      </Button>
                    </div>
                    <RockPaperScissors />
                  </motion.div>
                )}

                {activeTab === "games" && selectedGame === "battleship" && (
                  <motion.div
                    key="game-battleship"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    className="h-full"
                  >
                    <Battleship onBack={() => setSelectedGame(null)} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
