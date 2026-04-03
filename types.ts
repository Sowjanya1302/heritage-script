
export enum AppState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  TRANSLATING = 'TRANSLATING',
  RESULT = 'RESULT',
  ERROR = 'ERROR'
}

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface ExtractionResult {
  originalText: string;
  detectedScript: string;
  confidence: number;
  historicalContext?: string;
}

export interface TranslationResult {
  translatedText: string;
  targetLanguage: string;
}

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi' },
  { code: 'te', name: 'Telugu' },
  { code: 'ta', name: 'Tamil' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'es', name: 'Spanish' },
  { code: 'sa', name: 'Sanskrit' }
];
