export interface PixelCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AnalysisResult {
  status: 'pass' | 'warn' | 'fail';
  feedback: string[];
  score: number;
}

export interface ProcessedImage {
  blob: Blob;
  url: string;
  sizeKB: number;
  width: number;
  height: number;
}
