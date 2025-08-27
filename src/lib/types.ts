
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SpeciesGuess {
  commonName: string;
  scientificName: string;
  confidenceLevel: number;
  interestingFacts: string[];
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
  speciesGuess: SpeciesGuess;
  healthCheckRecommended: boolean;
  diseaseDetected: boolean | null; // Can be true, false, or null if not yet checked
  diseaseInfo: DiseaseInfo | null;
  timestamp: string;
  chatHistory: ChatMessage[];
}
