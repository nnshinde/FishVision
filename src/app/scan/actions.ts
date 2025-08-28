
'use server';

import { identifyFishSpecies } from '@/ai/flows/identify-fish-species';
import { detectFishDiseases } from '@/ai/flows/detect-fish-diseases';
import { chatAboutFish } from '@/ai/flows/chat-about-fish';
import { textToSpeech } from '@/ai/flows/text-to-speech';
import { getFishProfile } from '@/ai/flows/get-fish-profile';
import { generateFishImage } from '@/ai/flows/generate-fish-image';
import { identifyByDescription } from '@/ai/flows/identify-by-description';
import type { ScanResult, DiseaseInfo, FishProfile, IdentifiedByDescription } from '@/lib/types';
import type { ChatAboutFishInput } from '@/ai/flows/chat-about-fish';
import type { DetectFishDiseasesInput } from '@/ai/flows/detect-fish-diseases';
import type { TextToSpeechInput } from '@/ai/flows/text-to-speech';
import type { GetFishProfileInput } from '@/ai/flows/get-fish-profile';
import type { GenerateFishImageInput } from '@/ai/flows/generate-fish-image';
import type { IdentifyByDescriptionInput } from '@/ai/flows/identify-by-description';


export async function performSpeciesIdentification(
  photoDataUri: string
): Promise<{ success: boolean; data?: ScanResult; error?: string }> {

  if (!photoDataUri) {
    return { success: false, error: 'Image data is missing.' };
  }

  try {
    const speciesResult = await identifyFishSpecies({ photoDataUri });
    
    if (!speciesResult.speciesGuesses || speciesResult.speciesGuesses.length === 0) {
      return { success: false, error: 'Could not identify any fish in the photo.' };
    }

    const result: ScanResult = {
      id: new Date().getTime().toString(), // Use timestamp for simple unique ID
      photoDataUri,
      speciesGuesses: speciesResult.speciesGuesses,
      healthCheckRecommended: speciesResult.healthCheckRecommended,
      diseaseDetected: null, // Set to null initially
      diseaseInfo: null,
      timestamp: new Date().toISOString(),
      chatHistory: [],
      activeSpeciesIndex: 0,
      fishProfile: null,
      generatedAvatarUrl: null,
    };

    return { success: true, data: result };
  } catch (e) {
    console.error('Species Identification Error:', e);
    const errorMessage =
      e instanceof Error ? e.message : 'An unknown error occurred during analysis.';
    return { success: false, error: errorMessage };
  }
}

export async function performHealthAnalysis(
  input: DetectFishDiseasesInput
): Promise<{ success: boolean; diseaseDetected?: boolean; diseaseInfo?: DiseaseInfo | null; error?: string }> {
    if (!input.photoDataUri || !input.fishSpecies) {
        return { success: false, error: 'Missing required data for health analysis.' };
    }

    try {
        const diseaseResult = await detectFishDiseases(input);
        return { 
            success: true, 
            diseaseDetected: diseaseResult.diseaseDetected, 
            diseaseInfo: diseaseResult.diseaseInfo 
        };
    } catch (e) {
        console.error('Health Analysis Error:', e);
        const errorMessage =
        e instanceof Error ? e.message : 'An unknown error occurred during health analysis.';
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

export async function performTextToSpeech(
  input: TextToSpeechInput
): Promise<{ success: boolean; audioDataUri?: string; error?: string }> {
  try {
      const result = await textToSpeech(input);
      if (!result.audioDataUri) {
          return { success: false, error: 'No audio data was returned from the service.' };
      }
      return { success: true, audioDataUri: result.audioDataUri };
  } catch (e) {
      console.error('Text-to-Speech Error:', e);
      const errorMessage =
          e instanceof Error ? e.message : 'An unknown error occurred during TTS.';
      return { success: false, error: errorMessage };
  }
}

export async function performGetFishProfile(
  input: GetFishProfileInput
): Promise<{ success: boolean; profile?: FishProfile; error?: string }> {
  try {
    const result = await getFishProfile(input);
    return { success: true, profile: result };
  } catch (e) {
    console.error('Get Fish Profile Error:', e);
    const errorMessage =
      e instanceof Error ? e.message : 'An unknown error occurred while fetching the profile.';
    return { success: false, error: errorMessage };
  }
}

export async function performGenerateFishImage(
  input: GenerateFishImageInput
): Promise<{ success: boolean; imageUrl?: string; error?: string }> {
    try {
        const result = await generateFishImage(input);
        return { success: true, imageUrl: result.imageUrl };
    } catch (e) {
        console.error('Generate Fish Image Error:', e);
        const errorMessage =
            e instanceof Error ? e.message : 'An unknown error occurred while generating the image.';
        return { success: false, error: errorMessage };
    }
}

export async function performIdentifyByDescription(
  input: IdentifyByDescriptionInput
): Promise<{ success: boolean; data?: IdentifiedByDescription[]; error?: string }> {
    try {
        const result = await identifyByDescription(input);
        return { success: true, data: result.matches };
    } catch (e) {
        console.error('Identify By Description Error:', e);
        const errorMessage =
            e instanceof Error ? e.message : 'An unknown error occurred during identification.';
        return { success: false, error: errorMessage };
    }
}
