
import React, { useRef, useState, useEffect } from 'react';

interface UploaderProps {
  onImageSelect: (base64: string) => void;
  disabled?: boolean;
}

const Uploader: React.FC<UploaderProps> = ({ onImageSelect, disabled }) => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [isConfirmed, setIsConfirmed] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOriginalImage(reader.result as string);
        setBrightness(100);
        setContrast(100);
        setIsConfirmed(false);
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    if (originalImage && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        // Apply enhancements
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) grayscale(100%)`;
        ctx.drawImage(img, 0, 0);
      };
      img.src = originalImage;
    }
  }, [originalImage, brightness, contrast]);

  const handleConfirm = () => {
    if (canvasRef.current) {
      const enhancedBase64 = canvasRef.current.toDataURL('image/jpeg', 0.9);
      const pureBase64 = enhancedBase64.split(',')[1];
      onImageSelect(pureBase64);
      setIsConfirmed(true);
    }
  };

  const handleReset = () => {
    setOriginalImage(null);
    setIsConfirmed(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onImageSelect('');
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 rounded-xl border-2 border-dashed border-slate-700 bg-slate-800/50 transition-all duration-300">
      {!originalImage ? (
        <div 
          className="flex flex-col items-center justify-center py-12 space-y-4 cursor-pointer hover:border-amber-500"
          onClick={() => !disabled && fileInputRef.current?.click()}
        >
          <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center text-amber-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="text-center">
            <p className="text-xl font-semibold">Upload Manuscript</p>
            <p className="text-slate-400 mt-2">Faded ink? No problem. Adjust clarity after upload.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="relative group">
            <canvas 
              ref={canvasRef} 
              className={`w-full max-h-[400px] object-contain rounded-lg shadow-2xl bg-black transition-opacity ${isConfirmed ? 'opacity-50' : 'opacity-100'}`} 
            />
            {isConfirmed && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="bg-amber-500 text-slate-900 px-4 py-1 rounded-full font-bold text-sm shadow-xl">Processing Ready</span>
              </div>
            )}
            <button 
              onClick={handleReset}
              className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>

          {!isConfirmed && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-900/50 p-4 rounded-xl border border-slate-700">
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400 uppercase tracking-wider">
                  <span>Brightness</span>
                  <span className="text-amber-500">{brightness}%</span>
                </div>
                <input 
                  type="range" 
                  min="50" 
                  max="250" 
                  value={brightness} 
                  onChange={(e) => setBrightness(parseInt(e.target.value))}
                  className="w-full accent-amber-500 bg-slate-700 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400 uppercase tracking-wider">
                  <span>Contrast</span>
                  <span className="text-amber-500">{contrast}%</span>
                </div>
                <input 
                  type="range" 
                  min="50" 
                  max="250" 
                  value={contrast} 
                  onChange={(e) => setContrast(parseInt(e.target.value))}
                  className="w-full accent-amber-500 bg-slate-700 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>
              <button 
                onClick={handleConfirm}
                className="md:col-span-2 w-full bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 font-bold py-2 rounded-lg border border-amber-500/30 transition-all active:scale-[0.98]"
              >
                Apply & Confirm for AI Scan
              </button>
            </div>
          )}
        </div>
      )}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept="image/*" 
        disabled={disabled}
      />
    </div>
  );
};

export default Uploader;
