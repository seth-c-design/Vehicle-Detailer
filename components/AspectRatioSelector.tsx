import React from 'react';
import { AspectRatio } from '../types';
import { Maximize, Square, Smartphone, Monitor } from 'lucide-react';

interface AspectRatioSelectorProps {
  value: AspectRatio;
  onChange: (ratio: AspectRatio) => void;
  disabled?: boolean;
}

export const AspectRatioSelector: React.FC<AspectRatioSelectorProps> = ({ value, onChange, disabled }) => {
  const ratios: { id: AspectRatio; label: string; icon: React.ReactNode }[] = [
    { id: '1:1', label: 'Square (1:1)', icon: <Square className="w-4 h-4" /> },
    { id: '3:4', label: 'Portrait (3:4)', icon: <Smartphone className="w-4 h-4" /> },
    { id: '4:3', label: 'Landscape (4:3)', icon: <Monitor className="w-4 h-4" /> },
    { id: '9:16', label: 'Mobile (9:16)', icon: <Smartphone className="w-4 h-4" /> },
    { id: '16:9', label: 'Cinema (16:9)', icon: <Monitor className="w-4 h-4" /> },
  ];

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-zinc-400 flex items-center gap-2">
        <Maximize className="w-4 h-4" />
        Target Aspect Ratio
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        {ratios.map((r) => (
          <button
            key={r.id}
            onClick={() => onChange(r.id)}
            disabled={disabled}
            className={`
              flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border text-sm transition-all
              ${value === r.id
                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:bg-zinc-800'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            {r.icon}
            <span>{r.id}</span>
          </button>
        ))}
      </div>
    </div>
  );
};