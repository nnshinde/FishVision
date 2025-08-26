export interface ScanResult {
  id: string;
  photoDataUri: string;
  speciesName: string;
  confidenceLevel: number;
  diseaseDetected: boolean;
  diseaseDescription: string;
  timestamp: string;
}
