
export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

export interface GenerationConfig {
  aspectRatio: AspectRatio;
  promptEnhancement: string;
}

export interface GeneratedImage {
  url: string;
  originalPrompt: string;
}

export interface BatchItem {
  id: string;
  file: File;
  preview: string;
  mask: string | null;
  result: string | null;
  status: 'idle' | 'processing' | 'completed' | 'error';
  error?: string;
}
