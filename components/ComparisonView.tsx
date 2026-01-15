
import React, { useState } from 'react';
import { Download, ArrowLeft, Eye, EyeOff } from 'lucide-react';

interface ComparisonViewProps {
  originalImage: string; // Object URL
  generatedImage: string; // Base64 data URI
  onReset: () => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({ originalImage, generatedImage, onReset }) => {
  const [showOriginal, setShowOriginal] = useState(false);

  const handleDownload = () => {
    // Create a canvas to convert the output to JPG as requested
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Fill white background for JPG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/jpeg', 0.9); // High quality JPG
        link.download = `prodetail-final-${Date.now()}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    };
    img.src = generatedImage;
  };

  return (
    <div className="w-full space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <button 
          onClick={onReset}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Detail Another Asset
        </button>
        
        <div className="flex items-center gap-3">
          <button
            onMouseDown={() => setShowOriginal(true)}
            onMouseUp={() => setShowOriginal(false)}
            onMouseLeave={() => setShowOriginal(false)}
            onTouchStart={() => setShowOriginal(true)}
            onTouchEnd={() => setShowOriginal(false)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-medium transition-colors select-none"
          >
            {showOriginal ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            Compare to Pre-Detail
          </button>
          
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-900/20"
          >
            <Download className="w-4 h-4" />
            Download .JPG for Website
          </button>
        </div>
      </div>

      <div className="relative w-full aspect-square sm:aspect-video bg-black rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
        <div className="absolute inset-0 flex items-center justify-center">
            {showOriginal ? (
                 <img 
                 src={originalImage} 
                 alt="Original" 
                 className="w-full h-full object-contain"
               />
            ) : (
                <img 
                src={generatedImage} 
                alt="Detailed Result" 
                className="w-full h-full object-contain"
              />
            )}
        </div>

        <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-black/70 backdrop-blur-md rounded-md border border-white/10 text-[10px] font-bold tracking-widest text-white pointer-events-none uppercase">
          {showOriginal ? 'Status: PRE-DETAIL' : 'Status: PRO-DETAIL FINISHED'}
        </div>
      </div>
    </div>
  );
};
