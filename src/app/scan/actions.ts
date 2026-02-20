
'use server';

import { identifyFishSpecies } from '@/ai/flows/identify-fish-species';
import { chatAboutFish } from '@/ai/flows/chat-about-fish.ts';
import { textToSpeech } from '@/ai/flows/text-to-speech.ts';
import { getFishProfile } from '@/ai/flows/get-fish-profile.ts';
import { checkFishCompatibility } from '@/ai/flows/check-fish-compatibility.ts';
import { calculateTankStocking } from '@/ai/flows/calculate-tank-stocking.ts';
import { analyzeFishHealth } from '@/ai/flows/analyze-fish-health';

import type { ScanResult, FishProfile, SpeciesGuess, CompatibilitySummary, TankStockingResult } from '@/lib/types';
import type { IdentifyFishSpeciesOutput } from '@/ai/flows/identify-fish-species';
import type { ChatAboutFishInput } from '@/ai/flows/chat-about-fish.ts';
import type { TextToSpeechInput } from '@/ai/flows/text-to-speech.ts';
import type { GetFishProfileInput } from '@/ai/flows/get-fish-profile.ts';
import type { CheckFishCompatibilityInput } from '@/ai/flows/check-fish-compatibility.ts';
import type { CalculateTankStockingInput } from '@/ai/flows/calculate-tank-stocking.ts';
import { testApiKey as testApiKeyFlow } from '@/ai/flows/test-api-key';
import type { AnalyzeFishHealthInput, AnalyzeFishHealthOutput } from '@/ai/flows/analyze-fish-health';


export async function performSpeciesIdentification(
  photoDataUri: string
): Promise<{ success: boolean; data?: ScanResult; error?: string }> {
  if (!photoDataUri) {
    return { success: false, error: 'Image data is missing.' };
  }

  try {
    const identification: IdentifyFishSpeciesOutput = await identifyFishSpecies({ photoDataUri });

    if (identification.primary_species.common_name === 'Unknown') {
        return { success: false, error: identification.notes_for_user || "Could not identify fish in the image." };
    }

    const analysisFacts = [
      `Scene: ${identification.visual_analysis.scene_description}`,
      `Fish Details: ${identification.visual_analysis.primary_subject_description}`,
      `Setting: ${identification.visual_analysis.setting}`,
    ];
    if (identification.visual_analysis.notable_details) {
        analysisFacts.push(`Notes: ${identification.visual_analysis.notable_details}`);
    }

    const primaryGuess: SpeciesGuess = {
        commonName: identification.primary_species.common_name,
        scientificName: identification.primary_species.scientific_name,
        alternativeNames: [],
        confidenceLevel: identification.primary_species.confidence / 100,
        interestingFacts: [
            ...analysisFacts,
            ...identification.primary_species.key_visual_clues.map(clue => `Key Clue: ${clue}`)
        ],
    };

    const alternativeGuesses: SpeciesGuess[] = identification.alternative_matches.map(match => ({
        commonName: match.common_name,
        scientificName: match.scientific_name,
        alternativeNames: [],
        confidenceLevel: match.confidence / 100,
        interestingFacts: [match.why_considered]
    }));

    const result: ScanResult = {
      id: new Date().getTime().toString(),
      photoDataUri,
      speciesGuesses: [primaryGuess, ...alternativeGuesses],
      timestamp: new Date().toISOString(),
      chatHistory: [],
      activeSpeciesIndex: 0,
      fishProfile: null,
    };

    return { success: true, data: result };
  } catch (e) {
    console.error('Species Identification Error:', e);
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
      speciesGuesses: [speciesGuess],
      timestamp: new Date().toISOString(),
      chatHistory: [],
      activeSpeciesIndex: 0,
      fishProfile: null,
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
): Promise<{ success: boolean; data?: CompatibilitySummary; error?: string }> {
  if (!input.species || input.species.length < 2) {
    return { success: false, error: 'Please select at least two fish to check compatibility.' };
  }

  try {
    const result = await checkFishCompatibility(input);
    return { success: true, data: result };
  } catch (e) {
    console.error('Compatibility Check Error:', e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during compatibility check.';
    return { success: false, error: errorMessage };
  }
}

export async function performStockingCalculation(
  input: CalculateTankStockingInput
): Promise<{ success: boolean; data?: TankStockingResult; error?: string }> {
  
  try {
    const result = await calculateTankStocking(input);
    return { success: true, data: result };
  } catch (e) {
    console.error('Tank Stocking Calculation Error:', e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during calculation.';
    return { success: false, error: errorMessage };
  }
}


export async function performApiKeyTest(): Promise<{ success: boolean; message: string }> {
    return await testApiKeyFlow();
}

export async function performHealthAnalysis(
  input: AnalyzeFishHealthInput
): Promise<{ success: boolean; data?: AnalyzeFishHealthOutput; error?: string }> {
  try {
    const result = await analyzeFishHealth(input);
    return { success: true, data: result };
  } catch (e) {
    console.error('Health Analysis Error:', e);
    const errorMessage =
      e instanceof Error ? e.message : 'An unknown error occurred during health analysis.';
    return { success: false, error: errorMessage };
  }
}
