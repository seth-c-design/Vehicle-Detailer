
import React from 'react';
import { BatchItem } from '../types';
import { X, ShieldCheck, Loader2, CheckCircle2, AlertCircle, PenTool } from 'lucide-react';

interface BatchManagerProps {
  items: BatchItem[];
  onRemove: (id: string) => void;
  onEditMask: (id: string) => void;
  onSelect: (id: string) => void;
  selectedId: string | null;
  processing: boolean;
}

export const BatchManager: React.FC<BatchManagerProps> = ({ 
  items, onRemove, onEditMask, onSelect, selectedId, processing 
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {items.map((item) => (
        <div 
          key={item.id}
          onClick={() => onSelect(item.id)}
          className={`
            relative rounded-xl border overflow-hidden transition-all group cursor-pointer
            ${selectedId === item.id ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900'}
            ${item.status === 'processing' ? 'animate-pulse' : ''}
          `}
        >
          {/* Status Overlay */}
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
             {item.status === 'idle' && !processing && (
               <button 
                onClick={(e) => { e.stopPropagation(); onEditMask(item.id); }}
                className="p-2 bg-indigo-600 rounded-full text-white hover:bg-indigo-500 transition-colors"
                title="Edit Mask"
               >
                 <PenTool className="w-4 h-4" />
               </button>
             )}
          </div>

          <div className="aspect-square relative bg-black">
            <img src={item.preview} alt="Queue item" className="w-full h-full object-cover" />
            
            {/* Status Icons */}
            <div className="absolute top-2 right-2 flex gap-1">
              {item.status === 'completed' && <CheckCircle2 className="w-5 h-5 text-emerald-500 bg-zinc-900 rounded-full" />}
              {item.status === 'error' && <AlertCircle className="w-5 h-5 text-red-500 bg-zinc-900 rounded-full" />}
              {item.status === 'processing' && <Loader2 className="w-5 h-5 text-indigo-400 animate-spin bg-zinc-900 rounded-full" />}
            </div>

            {item.mask && (
              <div className="absolute bottom-2 left-2 p-1 bg-emerald-500/80 rounded-md" title="Mask Applied">
                <ShieldCheck className="w-3 h-3 text-white" />
              </div>
            )}
          </div>

          {!processing && item.status === 'idle' && (
            <button 
              onClick={(e) => { e.stopPropagation(); onRemove(item.id); }}
              className="absolute top-1 left-1 p-1 bg-black/60 rounded-full text-zinc-400 hover:text-white transition-colors z-20"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
};
