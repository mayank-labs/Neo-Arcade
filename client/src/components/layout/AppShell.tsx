import React from "react";
import Scene from "../background/Scene";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AppShellProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  return (
    <div className="relative w-full h-screen overflow-hidden text-foreground selection:bg-primary/30">
      <Scene />
      
      <div className="relative z-30 h-full flex flex-col">
        <header className="h-16 border-b border-border/40 bg-background/30 backdrop-blur-md px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-none border border-primary bg-primary/10 flex items-center justify-center">
              <div className="w-4 h-4 bg-primary rotate-45"></div>
            </div>
            <h1 className="text-xl font-bold tracking-widest text-primary">NEXUS</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1 bg-card/50 border border-border rounded-sm">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs font-ui uppercase tracking-wider text-muted-foreground">System Online</span>
            </div>
            <div className="w-10 h-10 border border-border bg-card/50 flex items-center justify-center hover:border-primary transition-colors cursor-pointer">
              <span className="font-ui font-bold">JD</span>
            </div>
          </div>
        </header>
        
        <main className="flex-1 overflow-hidden relative">
          {children}
        </main>
      </div>
    </div>
  );
}
