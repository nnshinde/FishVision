
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SpeciesGuess {
  commonName: string;
  scientificName: string;
  alternativeNames: string[];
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
  speciesGuesses: SpeciesGuess[]; // Changed from single object to array
  healthCheckRecommended: boolean;
  // Disease info is now tied to a specific fish, so we need to rethink this.
  // For now, let's keep it simple and have a top-level disease status.
  // A more advanced implementation would have disease info per identified fish.
  diseaseDetected: boolean | null; 
  diseaseInfo: DiseaseInfo | null;
  timestamp: string;
  chatHistory: ChatMessage[];
  activeSpeciesIndex: number; // To track which fish is being viewed in the UI
}
