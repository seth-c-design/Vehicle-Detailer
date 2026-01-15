
import React, { useRef, useEffect, useState } from 'react';
import { Brush, Eraser, Check, X, RotateCcw } from 'lucide-react';

interface MaskEditorProps {
  imageSrc: string;
  onSave: (maskDataUrl: string) => void;
  onCancel: () => void;
}

export const MaskEditor: React.FC<MaskEditorProps> = ({ imageSrc, onSave, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [mode, setMode] = useState<'brush' | 'eraser'>('brush');
  const [brushSize, setBrushSize] = useState(20);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    };
  }, [imageSrc]);

  useEffect(() => {
    if (canvasRef.current && dimensions.width > 0) {
      const canvas = canvasRef.current;
      canvas.width = dimensions.width;
      canvas.height = dimensions.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, [dimensions]);

  const getCoords = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault(); 
    setIsDrawing(true);
    const { x, y } = getCoords(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const { x, y } = getCoords(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.lineWidth = brushSize * (dimensions.width / 1000 * 2); 
      if (mode === 'brush') {
         ctx.globalCompositeOperation = 'source-over';
         ctx.strokeStyle = 'rgba(255, 50, 50, 0.5)'; // Semi-transparent red for visual
      } else {
         ctx.globalCompositeOperation = 'destination-out';
         ctx.strokeStyle = 'rgba(0,0,0,1)';
      }
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const ctx = canvasRef.current?.getContext('2d');
    ctx?.closePath();
  };
  
  const handleClear = () => {
    const ctx = canvasRef.current?.getContext('2d');
    ctx?.clearRect(0, 0, dimensions.width, dimensions.height);
  };

  const handleSave = () => {
    if (canvasRef.current) {
      onSave(canvasRef.current.toDataURL());
    }
  };

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-300 w-full">
      <div className="flex flex-col sm:flex-row items-center justify-between bg-zinc-900 p-4 rounded-xl border border-zinc-800 gap-4">
         <div className="flex items-center gap-4">
            <button 
              onClick={() => setMode('brush')}
              className={`p-2 rounded-lg transition-colors ${mode === 'brush' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:bg-zinc-800'}`}
              title="Brush"
            >
              <Brush className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setMode('eraser')}
              className={`p-2 rounded-lg transition-colors ${mode === 'eraser' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:bg-zinc-800'}`}
              title="Eraser"
            >
              <Eraser className="w-5 h-5" />
            </button>
            <div className="h-6 w-px bg-zinc-700 mx-2" />
            <div className="flex items-center gap-2">
               <span className="text-xs text-zinc-400 font-medium">Size</span>
               <input 
                 type="range" 
                 min="5" 
                 max="100" 
                 value={brushSize} 
                 onChange={(e) => setBrushSize(Number(e.target.value))}
                 className="w-20 sm:w-24 accent-indigo-500"
               />
            </div>
            <button onClick={handleClear} className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg ml-2" title="Clear All">
              <RotateCcw className="w-5 h-5" />
            </button>
         </div>
         <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button onClick={onCancel} className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg">
              <X className="w-5 h-5" />
            </button>
            <button onClick={handleSave} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium">
              <Check className="w-4 h-4" />
              Done
            </button>
         </div>
      </div>

      <div className="relative w-full bg-zinc-900/50 rounded-lg overflow-hidden border border-zinc-800 touch-none flex items-center justify-center">
         <div style={{ position: 'relative', maxWidth: '100%', maxHeight: '60vh' }}>
            <img 
              src={imageSrc} 
              alt="Reference" 
              className="max-w-full max-h-[60vh] object-contain pointer-events-none select-none block"
            />
            <canvas
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              className="absolute inset-0 w-full h-full object-contain cursor-crosshair"
            />
         </div>
      </div>
      <p className="text-center text-xs text-zinc-500">
        Paint over areas to protect (keep original). The AI will ignore these sections.
      </p>
    </div>
  );
};
