
import React, { useRef, useState } from 'react';
import { UploadCloud, Image as ImageIcon, Plus } from 'lucide-react';

interface ImageUploaderProps {
  onImagesSelect: (files: File[]) => void;
  currentCount: number;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImagesSelect, currentCount }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const remaining = 5 - currentCount;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (remaining > 0) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      // Cast the resulting array from Array.from to File[] to ensure the 'type' property is accessible during filtering
      const files = (Array.from(e.dataTransfer.files) as File[])
        .filter(file => file.type.startsWith('image/'))
        .slice(0, remaining);
      if (files.length > 0) {
        onImagesSelect(files);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files).slice(0, remaining);
      onImagesSelect(files);
    }
  };

  if (remaining <= 0) return null;

  return (
    <div
      onClick={() => fileInputRef.current?.click()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative group cursor-pointer
        w-full h-48 sm:h-64
        rounded-2xl border-2 border-dashed
        flex flex-col items-center justify-center
        transition-all duration-300 ease-in-out
        ${isDragging 
          ? 'border-indigo-500 bg-indigo-500/10' 
          : 'border-zinc-700 bg-zinc-900/50 hover:border-zinc-500 hover:bg-zinc-800/50'
        }
      `}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        multiple
        className="hidden"
      />
      
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <div className={`
          p-3 rounded-full transition-transform duration-300
          ${isDragging ? 'bg-indigo-500/20 scale-110' : 'bg-zinc-800 group-hover:scale-110'}
        `}>
          {currentCount > 0 ? (
            <Plus className={`w-6 h-6 ${isDragging ? 'text-indigo-400' : 'text-zinc-400'}`} />
          ) : isDragging ? (
            <UploadCloud className="w-8 h-8 text-indigo-400" />
          ) : (
            <ImageIcon className="w-8 h-8 text-zinc-400" />
          )}
        </div>
        
        <div className="space-y-1">
          <p className="text-lg font-semibold text-white">
            {currentCount > 0 ? `Add up to ${remaining} more` : isDragging ? 'Drop artwork here' : 'Upload Artworks'}
          </p>
          <p className="text-sm text-zinc-400">
            {currentCount > 0 ? 'Combine sketches for batch rendering' : 'Drag & drop or click to browse (Max 5)'}
          </p>
        </div>
      </div>
    </div>
  );
};
