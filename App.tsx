
import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { ComparisonView } from './components/ComparisonView';
import { MaskEditor } from './components/MaskEditor';
import { BatchManager } from './components/BatchManager';
import { BatchItem } from './types';
import { generateRealism, checkApiKey, requestApiKey } from './services/geminiService';
import { prepareImageForAI, compositeOutput } from './utils/imageUtils';
import { Loader2, AlertCircle, Sparkles, Key, Brush, Trash2, Lock } from 'lucide-react';

const App: React.FC = () => {
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(false);
  
  // Masking State
  const [isMasking, setIsMasking] = useState(false);

  useEffect(() => {
    checkApiKey().then(setHasKey);
  }, []);

  const handleApiKeySelection = async () => {
    try {
      await requestApiKey();
      const hasSelected = await checkApiKey();
      setHasKey(hasSelected);
      if (!hasSelected) {
        setError("Please connect a paid API key to process dealership assets.");
      } else {
        setError(null);
      }
    } catch (e) {
      console.error(e);
      setError("Failed to select API key.");
    }
  };

  const handleImagesSelect = (files: File[]) => {
    const newItems: BatchItem[] = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      preview: URL.createObjectURL(file),
      mask: null,
      result: null,
      status: 'idle'
    }));

    setBatchItems(prev => [...prev, ...newItems]);
    if (!selectedId) setSelectedId(newItems[0].id);
    setError(null);
  };

  const handleRemoveItem = (id: string) => {
    setBatchItems(prev => {
      const filtered = prev.filter(item => item.id !== id);
      if (selectedId === id) {
        setSelectedId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
  };

  const handleGenerateBatch = async () => {
    if (batchItems.length === 0 || !hasKey) return;

    setLoading(true);
    setError(null);

    const itemsToProcess = batchItems.map((item, index) => ({ item, index }))
      .filter(({ item }) => item.status !== 'completed');

    for (const { item, index } of itemsToProcess) {
      setBatchItems(prev => prev.map((it, idx) => idx === index ? { ...it, status: 'processing' } : it));
      setSelectedId(item.id);

      try {
        const { base64, aspectRatio } = await prepareImageForAI(item.file, item.mask);
        const resultBase64 = await generateRealism(base64, "image/png", aspectRatio);
        
        let finalImage = resultBase64;
        if (item.mask) {
          finalImage = await compositeOutput(item.file, item.mask, resultBase64, aspectRatio);
        }
        
        setBatchItems(prev => prev.map((it, idx) => idx === index ? { ...it, status: 'completed', result: finalImage } : it));
      } catch (err: any) {
        console.error(`Error processing ${item.id}:`, err);
        const msg = err.message || "Detailing failed";
        setBatchItems(prev => prev.map((it, idx) => idx === index ? { ...it, status: 'error', error: msg } : it));
        
        if (msg.includes("Requested entity was not found")) {
           setHasKey(false);
           setError("API Key session expired. Please reconnect.");
           break;
        }
      }
    }

    setLoading(false);
  };

  const handleSaveMask = (dataUrl: string) => {
    if (selectedId) {
      setBatchItems(prev => prev.map(item => item.id === selectedId ? { ...item, mask: dataUrl } : item));
    }
    setIsMasking(false);
  };

  const handleReset = () => {
    batchItems.forEach(item => URL.revokeObjectURL(item.preview));
    setBatchItems([]);
    setSelectedId(null);
    setError(null);
    setIsMasking(false);
  };

  const currentItem = batchItems.find(i => i.id === selectedId);
  const completedCount = batchItems.filter(i => i.status === 'completed').length;
  const isProcessingBatch = batchItems.some(i => i.status === 'processing');

  if (!hasKey) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center p-4">
            <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-6 shadow-2xl">
                <div className="w-16 h-16 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center mx-auto">
                    <Key className="w-8 h-8" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold mb-2 text-white">Dealer Access Required</h2>
                    <p className="text-slate-400 text-sm">
                        Connect a paid Google API key to access virtual detailing reconditioning.
                    </p>
                </div>
                <button 
                    onClick={handleApiKeySelection}
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                >
                    Authorize Session
                </button>
                <p className="text-xs text-slate-500">
                    Billing managed at <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">ai.google.dev</a>
                </p>
            </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-8 sm:py-12">
        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-xl flex items-center gap-3 animate-in fade-in duration-300">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {batchItems.length === 0 && (
          <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center space-y-2">
              <h2 className="text-3xl sm:text-4xl font-bold text-white">Virtual Inventory Reconditioning</h2>
              <p className="text-slate-400 text-lg">Remove debris and dust while preserving honest wear for professional listings.</p>
            </div>
            
            <ImageUploader onImagesSelect={handleImagesSelect} currentCount={0} />
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-slate-800/50">
               <div className="bg-slate-900/30 p-4 rounded-xl border border-slate-800/50">
                  <div className="text-blue-400 mb-2 text-xs font-bold tracking-wider uppercase flex items-center gap-2"><Trash2 className="w-4 h-4" /> Debris removal</div>
                  <div className="text-white font-medium">Remove Dirt & Dust</div>
                  <div className="text-xs text-slate-500 mt-1">Surgical cleanup of floor mats</div>
               </div>
               <div className="bg-slate-900/30 p-4 rounded-xl border border-slate-800/50">
                  <div className="text-blue-400 mb-2 text-xs font-bold tracking-wider uppercase flex items-center gap-2"><Lock className="w-4 h-4" /> Background Lock</div>
                  <div className="text-white font-medium">Original Surroundings</div>
                  <div className="text-xs text-slate-500 mt-1">Windows and ceiling left as-is</div>
               </div>
               <div className="bg-slate-900/30 p-4 rounded-xl border border-slate-800/50">
                  <div className="text-blue-400 mb-2 text-xs font-bold tracking-wider uppercase flex items-center gap-2"><Brush className="w-4 h-4" /> Trim Refresh</div>
                  <div className="text-white font-medium">Trim Rejuvenation</div>
                  <div className="text-xs text-slate-500 mt-1">Deep black plastic restoration</div>
               </div>
            </div>
          </div>
        )}

        {batchItems.length > 0 && (
          <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
               <div>
                  <h3 className="text-lg font-bold text-white">Batch Detailing Queue</h3>
                  <p className="text-xs text-slate-500 uppercase font-bold tracking-widest mt-0.5">
                    {completedCount} / {batchItems.length} ASSETS PROCESSED
                  </p>
               </div>
               <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="hidden lg:flex items-center gap-2 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20 uppercase">
                    <Lock className="w-3 h-3" />
                    Background Locked
                  </div>
                  <button 
                    onClick={handleReset} 
                    disabled={isProcessingBatch}
                    className="text-xs text-slate-400 hover:text-white transition-colors disabled:opacity-50"
                  >
                    Clear Project
                  </button>
                  <button
                    onClick={handleGenerateBatch}
                    disabled={loading || isMasking || completedCount === batchItems.length}
                    className={`
                      flex-1 sm:flex-none py-2.5 px-6 rounded-xl font-semibold text-white shadow-lg transition-all
                      flex items-center justify-center gap-2
                      ${(loading || isMasking || completedCount === batchItems.length)
                        ? 'bg-slate-800 cursor-not-allowed text-slate-500' 
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98]'
                      }
                    `}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Reconditioning Assets...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Detail All Vehicles</span>
                      </>
                    )}
                  </button>
               </div>
            </div>

            <div className="space-y-4">
              <BatchManager 
                items={batchItems} 
                onRemove={handleRemoveItem} 
                onEditMask={(id) => { setSelectedId(id); setIsMasking(true); }}
                onSelect={(id) => { if(!isMasking) setSelectedId(id); }}
                selectedId={selectedId}
                processing={loading}
              />
              <ImageUploader onImagesSelect={handleImagesSelect} currentCount={batchItems.length} />
            </div>

            {currentItem && (
              <div className="pt-8 border-t border-slate-800/50">
                {isMasking ? (
                  <div className="max-w-4xl mx-auto">
                    <MaskEditor 
                      imageSrc={currentItem.preview} 
                      onSave={handleSaveMask} 
                      onCancel={() => setIsMasking(false)} 
                    />
                  </div>
                ) : currentItem.result ? (
                  <ComparisonView 
                    originalImage={currentItem.preview} 
                    generatedImage={currentItem.result}
                    onReset={() => {}}
                  />
                ) : (
                  <div className="max-w-4xl mx-auto bg-slate-900 rounded-3xl border border-slate-800 p-8 text-center space-y-4 shadow-xl">
                    <div className="aspect-video max-w-md mx-auto relative group overflow-hidden rounded-xl border border-slate-800 bg-black/40">
                        <img src={currentItem.preview} alt="Queue item" className="w-full h-full object-contain" />
                        {currentItem.status === 'processing' && (
                          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4">
                              <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
                              <p className="text-white font-bold animate-pulse uppercase tracking-widest text-sm">VIRTUAL RECONDITIONING IN PROGRESS</p>
                              <p className="text-xs text-slate-400 mt-2">Removing temporary debris & restoring trim...</p>
                          </div>
                        )}
                        {currentItem.status === 'error' && (
                          <div className="absolute inset-0 bg-red-950/80 flex flex-col items-center justify-center p-6 text-center">
                              <AlertCircle className="w-10 h-10 text-red-400 mb-2" />
                              <p className="text-white font-bold">Process Error</p>
                              <p className="text-xs text-red-200 mt-2">{currentItem.error}</p>
                          </div>
                        )}
                    </div>
                    
                    {!isProcessingBatch && currentItem.status === 'idle' && (
                      <div className="space-y-4">
                        <p className="text-slate-400 text-sm">Review this asset or manually mask specific areas to bypass cleaning.</p>
                        <button 
                          onClick={() => setIsMasking(true)}
                          className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors"
                        >
                          Mark Protected Zones
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

          </div>
        )}
      </main>
    </div>
  );
};

export default App;
