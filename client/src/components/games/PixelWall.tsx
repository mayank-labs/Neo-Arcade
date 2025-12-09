import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Eraser, Paintbrush, Download, Trash2 } from "lucide-react";

export default function PixelWall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedColor, setSelectedColor] = useState("#00d9f9"); // Primary cyan
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushSize, setBrushSize] = useState([1]);
  
  const colors = [
    "#00d9f9", // Cyan (Primary)
    "#eab308", // Gold (Accent)
    "#ef4444", // Red (Destructive)
    "#ffffff", // White
    "#000000", // Black
    "#8b5cf6", // Violet
    "#10b981", // Emerald
    "#f97316", // Orange
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fill white background initially
    ctx.fillStyle = "#0d0f12"; // Dark background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    drawGrid(ctx, canvas.width, canvas.height);
  }, []);

  const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 0.5;
    const gridSize = 20;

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

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    paint(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const paint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing && e.type !== 'mousedown') return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const gridSize = 20;
    const col = Math.floor(x / gridSize);
    const row = Math.floor(y / gridSize);

    ctx.fillStyle = selectedColor;
    ctx.fillRect(col * gridSize, row * gridSize, gridSize, gridSize);
    
    // Re-draw border for the cell
    ctx.strokeStyle = "#1e293b";
    ctx.strokeRect(col * gridSize, row * gridSize, gridSize, gridSize);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    ctx.fillStyle = "#0d0f12";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGrid(ctx, canvas.width, canvas.height);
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
              />
            ))}
          </div>
          <div className="w-px h-6 bg-border mx-2" />
          <div className="flex items-center gap-2">
             <Paintbrush className="w-4 h-4 text-muted-foreground" />
             <span className="text-xs font-mono text-muted-foreground">GRID_MODE</span>
          </div>
        </div>
        
        <Button variant="ghost" size="sm" onClick={clearCanvas} className="text-destructive hover:bg-destructive/10">
          <Trash2 className="w-4 h-4 mr-2" /> CLEAR_ALL
        </Button>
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
        />
        <div className="absolute top-4 right-4 pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity">
           <span className="bg-black/80 text-primary text-[10px] px-2 py-1 font-mono border border-primary/20">800x600</span>
        </div>
      </div>
      
      <div className="text-center text-[10px] text-muted-foreground font-mono">
        Collaborative Grid v1.0 // Local Mode // Sync Disabled
      </div>
    </div>
  );
}
