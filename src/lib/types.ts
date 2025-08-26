export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ScanResult {
  id: string;
  photoDataUri: string;
  commonName: string;
  scientificName: string;
  confidenceLevel: number;
  diseaseDetected: boolean;
  diseaseDescription: string;
  timestamp: string;
  chatHistory: ChatMessage[];
}
