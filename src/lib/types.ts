export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SpeciesGuess {
  commonName: string;
  scientificName: string;
  confidenceLevel: number;
}

export interface DiseaseInfo {
  name: string;
  severity: 'Mild Concern' | 'Serious Issue' | 'Unknown';
  causes: string[];
  recommendations: string[];
}

export interface ScanResult {
  id: string;
  photoDataUri: string;
  speciesGuesses: SpeciesGuess[];
  diseaseDetected: boolean;
  diseaseInfo: DiseaseInfo | null;
  timestamp: string;
  chatHistory: ChatMessage[];
}
