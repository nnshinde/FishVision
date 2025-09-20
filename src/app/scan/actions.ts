
'use server';

import { identifyFishSpecies } from '@/ai/flows/identify-fish-species';
import { detectFishDiseases } from '@/ai/flows/detect-fish-diseases';
import { chatAboutFish } from '@/ai/flows/chat-about-fish';
import { textToSpeech } from '@/ai/flows/text-to-speech';
import { getFishProfile } from '@/ai/flows/get-fish-profile';
import { getExampleFishImages } from '@/ai/flows/get-example-fish-images';
import { checkFishCompatibility } from '@/ai/flows/check-fish-compatibility';
import { calculateTankStocking } from '@/ai/flows/calculate-tank-stocking';
import type { ScanResult, DiseaseInfo, FishProfile, SpeciesGuess, CompatibilityResult, TankStockingResult } from '@/lib/types';
import type { ChatAboutFishInput } from '@/ai/flows/chat-about-fish';
import type { DetectFishDiseasesInput } from '@/ai/flows/detect-fish-diseases';
import type { TextToSpeechInput } from '@/ai/flows/text-to-speech';
import type { GetFishProfileInput } from '@/ai/flows/get-fish-profile';
import type { GetExampleFishImagesInput } from '@/ai/flows/get-example-fish-images';
import type { CheckFishCompatibilityInput } from '@/ai/flows/check-fish-compatibility';
import type { CalculateTankStockingInput } from '@/ai/flows/calculate-tank-stocking';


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
      exampleImages: null,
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

export async function performGetExampleImages(
  input: GetExampleFishImagesInput
): Promise<{ success: boolean; imageUrls?: string[]; error?: string }> {
    if (!input.speciesName) {
        return { success: false, error: 'Missing species name for image generation.' };
    }

    try {
        const { imageUrls } = await getExampleFishImages(input);
        return { success: true, imageUrls };
    } catch (e) {
        console.error('Get Example Images Error:', e);
        const errorMessage =
            e instanceof Error ? e.message : 'An unknown error occurred during image generation.';
        return { success: false, error: errorMessage };
    }
}


export async function searchFishByName(
  speciesName: string
): Promise<{ success: boolean; data?: ScanResult; error?: string }> {
  if (!speciesName) {
    return { success: false, error: 'Species name is missing.' };
  }

  try {
    const speciesGuess: SpeciesGuess = {
        commonName: speciesName,
        scientificName: 'Searched by name', 
        alternativeNames: [], 
        confidenceLevel: 1, // User provided the name
        interestingFacts: [], // No facts to show for a direct search
    };

    const result: ScanResult = {
      id: new Date().getTime().toString(),
      // Use a transparent placeholder so no image box is rendered
      photoDataUri: "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=",
      speciesGuesses: [speciesGuess],
      healthCheckRecommended: false,
      diseaseDetected: null,
      diseaseInfo: null,
      timestamp: new Date().toISOString(),
      chatHistory: [],
      activeSpeciesIndex: 0,
      fishProfile: null,
      exampleImages: null,
      isSearchResult: true, // Flag this result as a search result
    };

    return { success: true, data: result };
  } catch (e) {
    console.error('Search Fish By Name Error:', e);
    const errorMessage =
      e instanceof Error ? e.message : 'An unknown error occurred during search.';
    return { success: false, error: errorMessage };
  }
}


export async function performCompatibilityCheck(
  input: CheckFishCompatibilityInput
): Promise<{ success: boolean; data?: CompatibilityResult[]; error?: string }> {
  if (!input.species || input.species.length < 2) {
    return { success: false, error: 'Please select at least two fish to check compatibility.' };
  }

  try {
    const result = await checkFishCompatibility(input);
    return { success: true, data: result.compatibilityResults };
  } catch (e) {
    console.error('Compatibility Check Error:', e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during compatibility check.';
    return { success: false, error: errorMessage };
  }
}

export async function performStockingCalculation(
  input: CalculateTankStockingInput
): Promise<{ success: boolean; data?: TankStockingResult; error?: string }> {
  if (!input.tankDetails.length || !input.tankDetails.width || !input.tankDetails.height || !input.fish.length) {
    return { success: false, error: 'Please provide tank dimensions and at least one fish.' };
  }

  try {
    const result = await calculateTankStocking(input);
    return { success: true, data: result };
  } catch (e) {
    console.error('Tank Stocking Calculation Error:', e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during calculation.';
    return { success: false, error: errorMessage };
  }
}
