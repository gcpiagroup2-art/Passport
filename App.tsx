import React, { useState, useRef } from 'react';
import { Upload, Download, RefreshCw, ShieldCheck, AlertTriangle, CheckCircle, Image as ImageIcon, Loader2 } from 'lucide-react';
import PhotoCropper from './components/PhotoCropper';
import { getCroppedImg, compressImage, blobToBase64 } from './utils/imageHelper';
import { analyzePassportPhoto } from './services/geminiService';
import { PixelCrop, ProcessedImage, AnalysisResult } from './types';

function App() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<ProcessedImage | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageSrc(reader.result?.toString() || null);
        setIsCropping(true);
        setProcessedImage(null);
        setAnalysis(null);
      });
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleCropComplete = async (crop: PixelCrop) => {
    if (!imageSrc) return;
    
    try {
      const croppedDataUrl = await getCroppedImg(imageSrc, crop);
      const compressed = await compressImage(croppedDataUrl, 250); // Target 250kb
      setProcessedImage(compressed);
      setIsCropping(false);
    } catch (e) {
      console.error(e);
      alert('Failed to process image');
    }
  };

  const handleAnalyze = async () => {
    if (!processedImage) return;
    setIsAnalyzing(true);
    try {
      // Convert current blob to base64 for Gemini
      const base64 = await blobToBase64(processedImage.blob);
      const result = await analyzePassportPhoto(base64);
      setAnalysis(result);
    } catch (e) {
      console.error(e);
      alert('AI analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const downloadImage = () => {
    if (!processedImage) return;
    const link = document.createElement('a');
    link.href = processedImage.url;
    link.download = 'passport-photo.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reset = () => {
    setImageSrc(null);
    setProcessedImage(null);
    setIsCropping(false);
    setAnalysis(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-lg">
                <ShieldCheck className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-blue-500">
              PassportPro AI
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-500">
             <span className="hidden sm:inline">35mm x 45mm</span>
             <span className="hidden sm:inline">•</span>
             <span className="hidden sm:inline">&lt; 250KB</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        
        {/* Upload State */}
        {!imageSrc && (
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-100 p-10 text-center transition-all hover:shadow-2xl">
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <ImageIcon className="w-10 h-10 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Create Your Passport Photo</h2>
              <p className="text-slate-500 mb-8">Upload a photo to automatically crop, resize, and check for compliance. We ensure 35x45mm dimensions and under 250KB file size.</p>
              
              <div className="relative group">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onSelectFile}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <button className="w-full bg-blue-600 text-white font-semibold py-4 px-6 rounded-xl shadow-lg group-hover:bg-blue-700 transition-all flex items-center justify-center gap-3">
                  <Upload className="w-5 h-5" />
                  Select Image
                </button>
              </div>
              <p className="mt-4 text-xs text-slate-400">Supports JPG, PNG, WEBP</p>
            </div>
          </div>
        )}

        {/* Cropping State */}
        {imageSrc && isCropping && (
          <div className="flex flex-col items-center justify-center min-h-[70vh]">
            <PhotoCropper 
              imageSrc={imageSrc} 
              onCropComplete={handleCropComplete}
              onCancel={reset}
            />
          </div>
        )}

        {/* Result State */}
        {processedImage && !isCropping && (
          <div className="grid md:grid-cols-2 gap-8 items-start">
            
            {/* Left Column: Preview */}
            <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100 flex flex-col items-center">
              <h3 className="text-lg font-semibold mb-6 w-full text-left">Photo Preview</h3>
              
              <div className="relative shadow-md border border-slate-200 inline-block bg-slate-100">
                <img 
                  src={processedImage.url} 
                  alt="Passport Preview" 
                  className="max-w-full h-auto"
                  style={{ width: '413px', maxHeight: '531px' }} // Visual representation of physical size
                />
                <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
                  {processedImage.sizeKB} KB
                </div>
              </div>

              <div className="w-full mt-6 grid grid-cols-2 gap-3">
                 <button 
                  onClick={reset}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors"
                >
                  <RefreshCw size={18} /> Start Over
                </button>
                <button 
                  onClick={downloadImage}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-md transition-all"
                >
                  <Download size={18} /> Download
                </button>
              </div>
            </div>

            {/* Right Column: AI Analysis */}
            <div className="flex flex-col gap-6">
              
              {/* Specs Card */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-semibold mb-4">Specifications</h3>
                <ul className="space-y-3">
                  <li className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Dimensions</span>
                    <span className="font-medium text-slate-900">35mm x 45mm</span>
                  </li>
                  <li className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">File Size</span>
                    <span className="font-medium text-green-600">{processedImage.sizeKB} KB (Limit: 250 KB)</span>
                  </li>
                  <li className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Format</span>
                    <span className="font-medium text-slate-900">JPEG</span>
                  </li>
                   <li className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Resolution</span>
                    <span className="font-medium text-slate-900">300 DPI (approx)</span>
                  </li>
                </ul>
              </div>

              {/* AI Analysis Card */}
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100 relative overflow-hidden">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-2">
                    <div className="bg-purple-100 p-2 rounded-lg">
                         <ShieldCheck className="w-5 h-5 text-purple-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">AI Compliance Check</h3>
                  </div>
                  {analysis && (
                     <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                        ${analysis.status === 'pass' ? 'bg-green-100 text-green-700' : 
                          analysis.status === 'warn' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                        {analysis.status}
                     </div>
                  )}
                </div>

                {!analysis && !isAnalyzing && (
                  <div className="text-center py-6">
                    <p className="text-slate-500 mb-6 text-sm">
                      Use Gemini AI to check if your photo meets official passport standards (lighting, background, expression).
                    </p>
                    <button 
                      onClick={handleAnalyze}
                      className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-medium shadow-md transition-all flex items-center justify-center gap-2"
                    >
                      Analyze with AI
                    </button>
                  </div>
                )}

                {isAnalyzing && (
                  <div className="flex flex-col items-center justify-center py-10">
                    <Loader2 className="w-8 h-8 text-purple-600 animate-spin mb-3" />
                    <p className="text-slate-500 text-sm font-medium animate-pulse">Consulting compliance officer...</p>
                  </div>
                )}

                {analysis && (
                   <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="text-4xl font-bold text-slate-900">{analysis.score}<span className="text-lg text-slate-400 font-normal">/100</span></div>
                        <div className="h-2 flex-1 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                                className={`h-full rounded-full ${analysis.score > 80 ? 'bg-green-500' : analysis.score > 50 ? 'bg-amber-500' : 'bg-red-500'}`} 
                                style={{ width: `${analysis.score}%` }}
                            ></div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {analysis.feedback.map((item, idx) => (
                           <div key={idx} className="flex gap-3 text-sm items-start bg-slate-50 p-3 rounded-lg">
                              {analysis.status === 'pass' ? 
                                <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" /> : 
                                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                              }
                              <span className="text-slate-700 leading-relaxed">{item}</span>
                           </div>
                        ))}
                      </div>
                   </div>
                )}

                {/* Decorative background element */}
                <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-purple-50 rounded-full blur-3xl -z-10"></div>
              </div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
