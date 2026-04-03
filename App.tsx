
import React, { useState, useEffect } from 'react';
import { AppState, ExtractionResult, TranslationResult, User } from './types';
import { extractTextFromImage, translateText, generateSpeech, decodeAudioData } from './services/geminiService';
import { authService } from './services/authService';
import Uploader from './components/Uploader';
import LanguageSelector from './components/LanguageSelector';
import Login from './components/Login';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(authService.getCurrentUser());
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [image, setImage] = useState<string | null>(null);
  const [extractionResult, setExtractionResult] = useState<ExtractionResult | null>(null);
  const [translationResult, setTranslationResult] = useState<TranslationResult | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<string>('English');
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    // Session check on mount
    if (authService.isAuthenticated()) {
      setCurrentUser(authService.getCurrentUser());
    }
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    setImage(null);
    setExtractionResult(null);
    setTranslationResult(null);
  };

  const handleImageSelect = (base64: string) => {
    setImage(base64);
    setError(null);
    if (!base64) {
      setExtractionResult(null);
      setTranslationResult(null);
    }
  };

  const processManuscript = async () => {
    if (!image) return;
    setAppState(AppState.PROCESSING);
    setError(null);
    try {
      const result = await extractTextFromImage(image);
      setExtractionResult(result);
      setAppState(AppState.IDLE);
    } catch (err: any) {
      console.error(err);
      setError("Failed to analyze manuscript. Try increasing contrast or brightness for faded scripts.");
      setAppState(AppState.ERROR);
    }
  };

  const handleTranslate = async () => {
    if (!extractionResult) return;
    setAppState(AppState.TRANSLATING);
    try {
      const result = await translateText(extractionResult.originalText, targetLanguage);
      setTranslationResult(result);
      setAppState(AppState.RESULT);
    } catch (err: any) {
      console.error(err);
      setError("Translation failed. Please try again.");
      setAppState(AppState.ERROR);
    }
  };

  const playTTS = async () => {
    if (!translationResult) return;
    setIsPlaying(true);
    try {
      const audioBytes = await generateSpeech(translationResult.translatedText);
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const audioBuffer = await decodeAudioData(audioBytes, audioCtx);
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);
      source.onended = () => setIsPlaying(false);
      source.start();
    } catch (err) {
      console.error(err);
      setIsPlaying(false);
    }
  };

  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-6 md:p-12 max-w-6xl mx-auto">
      <header className="w-full flex flex-col md:flex-row justify-between items-center gap-6 mb-12 border-b border-slate-800 pb-8">
        <div className="text-center md:text-left">
          <h1 className="text-3xl md:text-5xl font-heritage text-amber-500 mb-2 tracking-wider">
            Heritage Script Translator
          </h1>
          <p className="text-slate-500 text-sm max-w-md">
            Paleographer: <span className="text-slate-300 font-bold">{currentUser.name}</span>
          </p>
        </div>
        <button 
          onClick={handleLogout}
          className="text-xs uppercase tracking-widest text-slate-500 hover:text-amber-500 font-bold flex items-center gap-2 transition-colors border border-slate-800 hover:border-amber-500/30 px-4 py-2 rounded-full"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Seal Vault
        </button>
      </header>

      <main className="w-full grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-8">
          <section className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <span className="text-amber-500">01.</span> Preprocess & Extract
              </h2>
              {appState === AppState.ERROR && (
                <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded">Update Settings</span>
              )}
            </div>
            
            <Uploader onImageSelect={handleImageSelect} disabled={appState === AppState.PROCESSING} />
            
            <div className="mt-6 flex justify-end">
              <button 
                onClick={processManuscript}
                disabled={!image || appState !== AppState.IDLE}
                className="bg-amber-500 hover:bg-amber-600 disabled:bg-slate-700 text-slate-900 font-bold px-8 py-3 rounded-lg transition-all shadow-lg shadow-amber-500/20 active:scale-95 flex items-center gap-2"
              >
                {appState === AppState.PROCESSING ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Extracting Script...
                  </>
                ) : 'Analyze Artifact'}
              </button>
            </div>
          </section>

          {extractionResult && (
            <section className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <span className="text-amber-500">02.</span> Extracted Text
              </h2>
              <div className="parchment-bg p-6 rounded-lg shadow-inner min-h-[150px] font-heritage relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 text-[10px] font-sans text-amber-800/60 uppercase tracking-widest font-bold">
                  {extractionResult.detectedScript} • {Math.round(extractionResult.confidence * 100)}% Confidence
                </div>
                <p className="whitespace-pre-wrap leading-relaxed text-lg pt-4">
                  {extractionResult.originalText}
                </p>
                {extractionResult.historicalContext && (
                  <div className="mt-6 pt-4 border-t border-amber-900/10 text-xs italic opacity-80 leading-relaxed font-sans">
                    <strong>Context:</strong> {extractionResult.historicalContext}
                  </div>
                )}
              </div>
              
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                <LanguageSelector 
                  selectedLanguage={targetLanguage} 
                  onLanguageChange={setTargetLanguage}
                  disabled={appState === AppState.TRANSLATING}
                />
                <button 
                  onClick={handleTranslate}
                  disabled={appState === AppState.TRANSLATING}
                  className="w-full bg-slate-200 hover:bg-white text-slate-900 font-bold px-8 py-3 rounded-lg transition-all active:scale-95 disabled:opacity-50"
                >
                  {appState === AppState.TRANSLATING ? 'Translating...' : 'Translate'}
                </button>
              </div>
            </section>
          )}
        </div>

        <div className="space-y-8">
          {translationResult ? (
            <section className="bg-slate-900/50 p-8 rounded-2xl border border-amber-500/30 shadow-2xl h-fit sticky top-12 animate-in fade-in zoom-in-95 duration-500">
              <div className="flex justify-between items-start mb-6 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-2xl font-bold text-amber-500">Digital Version</h2>
                  <p className="text-slate-500 text-sm mt-1">Rendered in Modern {translationResult.targetLanguage}</p>
                </div>
                <div className="px-3 py-1 bg-amber-500/10 text-amber-500 rounded-full text-[10px] font-bold uppercase tracking-widest border border-amber-500/20">
                  AI Enhanced
                </div>
              </div>
              
              <div className="bg-slate-800/30 border border-slate-700/50 p-6 rounded-xl mb-8 min-h-[200px]">
                <p className="text-lg leading-relaxed text-slate-200 whitespace-pre-wrap">
                  {translationResult.translatedText}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={playTTS}
                  disabled={isPlaying}
                  className="flex-1 flex items-center justify-center gap-3 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold py-4 rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isPlaying ? (
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        <div className="w-1 h-4 bg-slate-900 animate-bounce" style={{animationDelay: '0s'}}></div>
                        <div className="w-1 h-4 bg-slate-900 animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-1 h-4 bg-slate-900 animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                      <span>Reading...</span>
                    </div>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      </svg>
                      Listen to Translation
                    </>
                  )}
                </button>
                <button 
                  title="Download Transcription"
                  onClick={() => {
                    const blob = new Blob([translationResult.translatedText], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `Heritage_Translation_${translationResult.targetLanguage}.txt`;
                    a.click();
                  }}
                  className="px-6 py-4 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center border border-slate-600"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                </button>
              </div>
            </section>
          ) : (
            <div className="h-full min-h-[400px] border-2 border-dashed border-slate-800 rounded-2xl flex flex-col items-center justify-center p-12 text-center text-slate-500/50">
              <div className="w-20 h-20 border-2 border-slate-800 rounded-full flex items-center justify-center mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-sm font-medium uppercase tracking-widest mb-2">Awaiting Analysis</p>
              <p className="text-xs max-w-[200px]">Extract script first to generate modern digital translation.</p>
            </div>
          )}
        </div>
      </main>

      {error && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 border border-red-500/50 text-red-400 px-6 py-4 rounded-2xl shadow-[0_0_50px_rgba(239,68,68,0.2)] flex items-center gap-4 animate-in slide-in-from-bottom-10">
          <div className="w-8 h-8 bg-red-500/10 rounded-full flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold">Analysis Error</p>
            <p className="text-xs opacity-80">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="text-slate-500 hover:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}

      <footer className="mt-24 py-8 border-t border-slate-800/50 w-full text-center text-slate-600 text-xs">
        <p className="mb-2">Ancient Script Analysis Engine v2.1 • Powered by Google Gemini</p>
        <p>&copy; {new Date().getFullYear()} Heritage Script to Multilingual Translator.</p>
      </footer>
    </div>
  );
};

export default App;
