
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

export interface FishProfile {
    careLevel: 'Beginner' | 'Intermediate' | 'Expert' | 'Unknown';
    temperament: 'Peaceful' | 'Semi-aggressive' | 'Aggressive' | 'Unknown';
    diet: string;
    minTankSize: string;
    temperatureRange: string;
    phRange: string;
    tankMates: string[];
    summary: string;
}

export interface ScanResult {
  id: string;
  photoDataUri: string;
  speciesGuesses: SpeciesGuess[];
  healthCheckRecommended: boolean;
  diseaseDetected: boolean | null; 
  diseaseInfo: DiseaseInfo | null;
  timestamp: string;
  chatHistory: ChatMessage[];
  activeSpeciesIndex: number;
  fishProfile: FishProfile | null;
  exampleImages: string[] | null;
  isSearchResult?: boolean;
}

export interface CompatibilityResult {
  fish1: string;
  fish2: string;
  compatibility: 'Compatible' | 'Caution' | 'Incompatible';
  reason: string;
}

export interface TankStockingResult {
  totalVolume: number;
  stockingLevelPercent: number;
  stockingLevel: 'Understocked' | 'Good' | 'Slightly Overstocked' | 'Overstocked' | 'N/A';
  summary: string;
  recommendations: string[];
}
