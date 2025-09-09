
'use server';

import { identifyFishSpecies } from '@/ai/flows/identify-fish-species';
import { detectFishDiseases } from '@/ai/flows/detect-fish-diseases';
import { chatAboutFish } from '@/ai/flows/chat-about-fish';
import { textToSpeech } from '@/ai/flows/text-to-speech';
import { getFishProfile } from '@/ai/flows/get-fish-profile';
import { getExampleFishImages } from '@/ai/flows/get-example-fish-images';
import type { ScanResult, DiseaseInfo, FishProfile, SpeciesGuess } from '@/lib/types';
import type { ChatAboutFishInput } from '@/ai/flows/chat-about-fish';
import type { DetectFishDiseasesInput } from '@/ai/flows/detect-fish-diseases';
import type { TextToSpeechInput } from '@/ai/flows/text-to-speech';
import type { GetFishProfileInput } from '@/ai/flows/get-fish-profile';
import type { GetExampleFishImagesInput } from '@/ai/flows/get-example-fish-images';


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
    // Fetch profile and images in parallel
    const [profileResult, imagesResult] = await Promise.all([
      getFishProfile({ speciesName }),
      getExampleFishImages({ speciesName }),
    ]);

    if (!profileResult) {
        return { success: false, error: 'Could not find a profile for this fish.' };
    }

    // We need at least one image to show.
    if (!imagesResult.imageUrls || imagesResult.imageUrls.length === 0) {
        return { success: false, error: 'Could not find images for this fish.'}
    }

    const speciesGuess: SpeciesGuess = {
        commonName: speciesName,
        // We don't have this from the profile, so we can leave it blank or make it clear it's a search result
        scientificName: 'Looked up by name', 
        alternativeNames: [], // Not available from this flow
        confidenceLevel: 1, // 100% because user provided the name
        interestingFacts: [profileResult.summary], // Use the summary as an interesting fact
    };

    const result: ScanResult = {
      id: new Date().getTime().toString(),
      // Use the first generated image as the "scanned" photo
      photoDataUri: imagesResult.imageUrls[0], 
      speciesGuesses: [speciesGuess],
      healthCheckRecommended: false, // Not applicable for search
      diseaseDetected: null,
      diseaseInfo: null,
      timestamp: new Date().toISOString(),
      chatHistory: [],
      activeSpeciesIndex: 0,
      fishProfile: profileResult,
      // Store the other images as examples
      exampleImages: imagesResult.imageUrls,
    };

    return { success: true, data: result };
  } catch (e) {
    console.error('Search Fish By Name Error:', e);
    const errorMessage =
      e instanceof Error ? e.message : 'An unknown error occurred during search.';
    return { success: false, error: errorMessage };
  }
}
