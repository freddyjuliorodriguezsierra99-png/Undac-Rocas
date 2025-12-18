
import React, { useState, useEffect } from 'react';
import { AppState, RockAnalysis } from './types';
import { GeminiService } from './services/geminiService';
import Camera from './components/Camera';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
  }
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    image: null,
    analysis: null,
    videoUrl: null,
    isAnalyzing: false,
    isAnimating: false,
    error: null,
    animationProgress: ""
  });
  const [showCamera, setShowCamera] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setState(prev => ({ ...prev, image: base64, analysis: null, videoUrl: null, error: null }));
        analyzeRock(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCapture = (base64: string) => {
    setState(prev => ({ ...prev, image: base64, analysis: null, videoUrl: null, error: null }));
    setShowCamera(false);
    analyzeRock(base64);
  };

  const analyzeRock = async (imageB64: string) => {
    if (window.aistudio) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await window.aistudio.openSelectKey();
      }
    }

    setState(prev => ({ ...prev, isAnalyzing: true, error: null }));
    try {
      const result = await GeminiService.analyzeRock(imageB64);
      setState(prev => ({ ...prev, analysis: result, isAnalyzing: false }));
    } catch (err: any) {
      if (err.message?.includes("Requested entity was not found") && window.aistudio) {
        await window.aistudio.openSelectKey();
      }
      setState(prev => ({ 
        ...prev, 
        isAnalyzing: false, 
        error: "Error al identificar la roca. Intenta con una imagen más clara." 
      }));
      console.error(err);
    }
  };

  const startAnimation = async () => {
    if (!state.image || !state.analysis) return;

    try {
      if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await window.aistudio.openSelectKey();
        }
      }

      setState(prev => ({ ...prev, isAnimating: true, error: null }));
      const videoUrl = await GeminiService.animateRock(
        state.image, 
        `Anima esta roca ${state.analysis.name} en su hábitat natural con iluminación majestuosa.`,
        (msg) => setState(prev => ({ ...prev, animationProgress: msg }))
      );
      setState(prev => ({ ...prev, videoUrl, isAnimating: false }));
    } catch (err: any) {
      if (err.message?.includes("Requested entity was not found") && window.aistudio) {
        await window.aistudio.openSelectKey();
      }
      setState(prev => ({ 
        ...prev, 
        isAnimating: false, 
        error: "La animación falló. Inténtalo de nuevo." 
      }));
    }
  };

  const reset = () => {
    setState({
      image: null,
      analysis: null,
      videoUrl: null,
      isAnalyzing: false,
      isAnimating: false,
      error: null,
      animationProgress: ""
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Cabecera */}
      <header className="bg-slate-900 text-white shadow-lg sticky top-0 z-30 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500 p-2 rounded-xl shadow-inner">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-slate-900" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter uppercase">Undac Rocas</h1>
            <p className="text-[10px] text-amber-400 font-bold tracking-widest uppercase">Ingeniería Geológica</p>
          </div>
        </div>
        <button onClick={reset} className="text-xs font-bold bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full transition-all border border-white/10">
          NUEVO ANÁLISIS
        </button>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-6 md:p-10 space-y-10">
        {!state.image ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-10 animate-in fade-in zoom-in-95 duration-700">
            <div className="relative">
              <div className="absolute -inset-4 bg-amber-500/20 blur-3xl rounded-full"></div>
              <div className="relative bg-white p-10 rounded-full shadow-2xl border border-slate-100">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 002-2H4a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            
            <div className="max-w-md">
              <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Geología en tus manos</h2>
              <p className="text-slate-500 mt-4 text-lg">Analiza rocas y minerales al instante con IA especializada para la UNDAC.</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
              <button 
                onClick={() => setShowCamera(true)}
                className="flex-1 bg-slate-900 hover:bg-black text-white px-8 py-5 rounded-2xl font-bold shadow-2xl shadow-slate-900/20 transition-all flex items-center justify-center gap-3 group"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500 group-hover:scale-110 transition-transform" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
                USAR CÁMARA
              </button>
              <label className="flex-1 bg-white border-2 border-slate-200 hover:border-slate-900 hover:text-slate-900 px-8 py-5 rounded-2xl font-bold text-slate-500 cursor-pointer transition-all flex items-center justify-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
                SUBIR FOTO
                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
              </label>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-10 items-start">
            {/* Columna Visual */}
            <div className="space-y-6 sticky top-28">
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl bg-slate-200 relative">
                <img src={state.image} alt="Roca" className="w-full h-full object-cover" />
                {state.isAnalyzing && (
                  <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-md flex flex-col items-center justify-center text-white p-8 text-center">
                    <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-6"></div>
                    <span className="font-black text-xl tracking-tight uppercase">Analizando Estructura...</span>
                    <p className="text-slate-300 text-sm mt-2">Consultando modelos petrográficos avanzados</p>
                  </div>
                )}
              </div>

              {state.videoUrl ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-700">
                  <div className="aspect-video rounded-3xl overflow-hidden shadow-2xl bg-black ring-4 ring-amber-500/20">
                    <video src={state.videoUrl} controls autoPlay loop className="w-full h-full object-cover" />
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Visualización cinematográfica generada por VEO</p>
                  </div>
                </div>
              ) : state.analysis && !state.isAnimating ? (
                <button 
                  onClick={startAnimation}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 px-8 py-5 rounded-2xl font-black shadow-xl transition-all flex items-center justify-center gap-3 group uppercase tracking-tight"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 group-hover:rotate-12 transition-transform" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                  </svg>
                  GENERAR ANIMACIÓN 3D
                </button>
              ) : state.isAnimating && (
                <div className="p-8 bg-slate-900 rounded-3xl text-center space-y-6 shadow-2xl border border-amber-500/30">
                  <div className="relative flex justify-center">
                    <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
                  </div>
                  <div>
                    <p className="text-white font-black text-lg uppercase tracking-tight">Renderizando Video</p>
                    <p className="text-slate-400 text-sm mt-2 italic">"{state.animationProgress}"</p>
                  </div>
                </div>
              )}
            </div>

            {/* Columna de Información */}
            <div className="space-y-8">
              {state.error && (
                <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-5 rounded-2xl flex items-center gap-4 animate-bounce">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <p className="font-bold">{state.error}</p>
                </div>
              )}

              {state.analysis && (
                <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-700">
                  <div className="bg-white p-8 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100">
                    <div className="flex justify-between items-start mb-6">
                      <h2 className="text-4xl font-black text-slate-900 leading-none">{state.analysis.name}</h2>
                      <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm ${
                        state.analysis.type.includes('Ígnea') ? 'bg-orange-100 text-orange-700' :
                        state.analysis.type.includes('Sedimentaria') ? 'bg-amber-100 text-amber-700' :
                        'bg-purple-100 text-purple-700'
                      }`}>
                        {state.analysis.type}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-6 pt-6 border-t border-slate-50">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Textura</p>
                        <p className="text-slate-800 font-bold">{state.analysis.texture}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Composición</p>
                        <p className="text-slate-800 font-bold">{state.analysis.composition}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6">Rasgos Identificativos</h3>
                    <div className="space-y-4">
                      {state.analysis.characteristics.map((char, i) => (
                        <div key={i} className="flex items-start gap-4">
                          <div className="mt-1.5 w-2 h-2 rounded-full bg-amber-500 shrink-0"></div>
                          <p className="text-slate-700 leading-tight font-medium">{char}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-900 p-8 rounded-[2rem] shadow-2xl text-white relative overflow-hidden">
                    <div className="absolute -right-10 -bottom-10 opacity-10">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-40 w-40" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <h3 className="text-xs font-black text-amber-500 uppercase tracking-widest mb-4">Génesis Geológica</h3>
                    <p className="text-slate-200 leading-relaxed italic text-lg relative z-10">
                      "{state.analysis.geologicalContext}"
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="mt-20 py-16 bg-white border-t border-slate-100 text-center">
        <div className="max-w-4xl mx-auto flex flex-col items-center gap-8">
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 text-slate-900 font-black text-2xl tracking-tighter uppercase">
              <span className="bg-slate-900 text-white px-3 py-1 rounded-lg">UNDAC</span>
            </div>
            <p className="text-slate-400 text-[10px] font-black tracking-[0.3em] uppercase">Ingeniería Geológica</p>
          </div>
          
          <div className="bg-slate-50 px-8 py-4 rounded-2xl border border-slate-100">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">Desarrollado por</p>
            <p className="text-slate-900 font-black text-xl">Eder.R / Freddy R.</p>
          </div>

          <div className="space-y-1">
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Proyecto: Undac Rocas</p>
            <p className="text-slate-300 text-[10px]">Gemini 3 Pro + Google Veo 3.1 AI Research</p>
          </div>
        </div>
      </footer>

      {showCamera && (
        <Camera 
          onCapture={handleCapture}
          onClose={() => setShowCamera(false)}
        />
      )}
    </div>
  );
};

export default App;
