import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Paintbrush, Trash2, Users } from "lucide-react";
import { socket } from "@/lib/socket";

export default function PixelWall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedColor, setSelectedColor] = useState("#00d9f9");
  const [isDrawing, setIsDrawing] = useState(false);
  const [activeUsers, setActiveUsers] = useState<string[]>([]);
  const [isJoined, setIsJoined] = useState(false);
  
  const colors = [
    "#00d9f9",
    "#eab308",
    "#ef4444",
    "#ffffff",
    "#000000",
    "#8b5cf6",
    "#10b981",
    "#f97316",
  ];

  const gridSize = 20;

  useEffect(() => {
    socket.emit("join_pixel_wall");
    setIsJoined(true);

    const handlePixelState = (data: { pixels: { [key: string]: string } }) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#0d0f12";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, canvas.width, canvas.height);

      for (const [key, color] of Object.entries(data.pixels)) {
        const [col, row] = key.split(",").map(Number);
        ctx.fillStyle = color;
        ctx.fillRect(col * gridSize, row * gridSize, gridSize, gridSize);
        ctx.strokeStyle = "#1e293b";
        ctx.strokeRect(col * gridSize, row * gridSize, gridSize, gridSize);
      }
    };

    const handlePixelUpdate = (data: { key: string; color: string }) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const [col, row] = data.key.split(",").map(Number);
      ctx.fillStyle = data.color;
      ctx.fillRect(col * gridSize, row * gridSize, gridSize, gridSize);
      ctx.strokeStyle = "#1e293b";
      ctx.strokeRect(col * gridSize, row * gridSize, gridSize, gridSize);
    };

    const handlePixelCleared = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#0d0f12";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, canvas.width, canvas.height);
    };

    const handlePixelUsers = (users: string[]) => {
      setActiveUsers(users);
    };

    socket.on("pixel_state", handlePixelState);
    socket.on("pixel_update", handlePixelUpdate);
    socket.on("pixel_cleared", handlePixelCleared);
    socket.on("pixel_users", handlePixelUsers);

    return () => {
      socket.off("pixel_state", handlePixelState);
      socket.off("pixel_update", handlePixelUpdate);
      socket.off("pixel_cleared", handlePixelCleared);
      socket.off("pixel_users", handlePixelUsers);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0d0f12";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGrid(ctx, canvas.width, canvas.height);
  }, []);

  const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 0.5;

    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  };

  const getGridCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const col = Math.floor(x / gridSize);
    const row = Math.floor(y / gridSize);
    return { col, row };
  };

  const paintCell = (col: number, row: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = selectedColor;
    ctx.fillRect(col * gridSize, row * gridSize, gridSize, gridSize);
    ctx.strokeStyle = "#1e293b";
    ctx.strokeRect(col * gridSize, row * gridSize, gridSize, gridSize);

    socket.emit("pixel_draw", { key: `${col},${row}`, color: selectedColor });
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const coords = getGridCoords(e);
    if (coords) paintCell(coords.col, coords.row);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const paint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const coords = getGridCoords(e);
    if (coords) paintCell(coords.col, coords.row);
  };

  const clearCanvas = () => {
    socket.emit("pixel_clear");
  };

  return (
    <div className="flex flex-col h-full gap-4 p-4">
      <div className="flex justify-between items-center bg-black/40 p-3 border border-border">
        <div className="flex items-center gap-4">
          <div className="flex gap-1">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => setSelectedColor(color)}
                className={`w-6 h-6 rounded-sm border ${selectedColor === color ? 'border-white scale-110' : 'border-transparent hover:border-white/50'} transition-all`}
                style={{ backgroundColor: color }}
                data-testid={`color-${color.replace('#', '')}`}
              />
            ))}
          </div>
          <div className="w-px h-6 bg-border mx-2" />
          <div className="flex items-center gap-2">
            <Paintbrush className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-mono text-muted-foreground">COLLABORATIVE</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
            <Users className="w-4 h-4" />
            <span data-testid="text-user-count">{activeUsers.length} online</span>
          </div>
          <Button variant="ghost" size="sm" onClick={clearCanvas} className="text-destructive hover:bg-destructive/10" data-testid="button-clear-canvas">
            <Trash2 className="w-4 h-4 mr-2" /> CLEAR_ALL
          </Button>
        </div>
      </div>

      <div className="flex-1 bg-black/20 border border-border flex items-center justify-center overflow-hidden relative group cursor-crosshair">
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          onMouseDown={startDrawing}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onMouseMove={paint}
          className="shadow-2xl"
          data-testid="canvas-pixel-wall"
        />
        <div className="absolute top-4 right-4 pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity">
          <span className="bg-black/80 text-primary text-[10px] px-2 py-1 font-mono border border-primary/20">800x600</span>
        </div>
      </div>
      
      <div className="text-center text-[10px] text-muted-foreground font-mono">
        Collaborative Grid v1.0 // Sync Enabled // {activeUsers.length} user{activeUsers.length !== 1 ? 's' : ''} drawing
      </div>
    </div>
  );
}
