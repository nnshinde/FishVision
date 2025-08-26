'use server';

import { identifyFishSpecies } from '@/ai/flows/identify-fish-species';
import { detectFishDiseases } from '@/ai/flows/detect-fish-diseases';
import { chatAboutFish } from '@/ai/flows/chat-about-fish';
import type { ScanResult } from '@/lib/types';
import type { ChatAboutFishInput } from '@/ai/flows/chat-about-fish';

export async function performAnalysis(
  photoDataUri: string
): Promise<{ success: boolean; data?: ScanResult; error?: string }> {

  if (!photoDataUri) {
    return { success: false, error: 'Image data is missing.' };
  }

  try {
    const speciesResult = await identifyFishSpecies({ photoDataUri });
    
    const diseaseResult = await detectFishDiseases({
      photoDataUri,
      fishSpecies: speciesResult.commonName || 'Unknown fish',
    });

    const result: ScanResult = {
      id: new Date().getTime().toString(), // Use timestamp for simple unique ID
      photoDataUri,
      commonName: speciesResult.commonName,
      scientificName: speciesResult.scientificName,
      confidenceLevel: speciesResult.confidenceLevel,
      diseaseDetected: diseaseResult.diseaseDetected,
      diseaseDescription: diseaseResult.diseaseDescription,
      timestamp: new Date().toISOString(),
      chatHistory: [],
    };

    return { success: true, data: result };
  } catch (e) {
    console.error('AI Analysis Error:', e);
    const errorMessage =
      e instanceof Error ? e.message : 'An unknown error occurred during analysis.';
    return { success: false, error: errorMessage };
  }
}

export async function performChat(
  input: ChatAboutFishInput
): Promise<{ success: boolean; answer?: string; error?: string }> {
  try {
    const result = await chatAboutFish(input);
    return { success: true, answer: result.answer };
  } catch (e) {
    console.error('Chat Error:', e);
    const errorMessage =
      e instanceof Error ? e.message : 'An unknown error occurred during chat.';
    return { success: false, error: errorMessage };
  }
}
