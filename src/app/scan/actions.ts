
'use server';

import { identifyFishSpecies } from '@/ai/flows/identify-fish-species';
import { detectFishDiseases } from '@/ai/flows/detect-fish-diseases';
import { chatAboutFish } from '@/ai/flows/chat-about-fish';
import { textToSpeech } from '@/ai/flows/text-to-speech';
import type { ScanResult, DiseaseInfo } from '@/lib/types';
import type { ChatAboutFishInput } from '@/ai/flows/chat-about-fish';
import type { DetectFishDiseasesInput } from '@/ai/flows/detect-fish-diseases';
import type { TextToSpeechInput } from '@/ai/flows/text-to-speech';
import {ai} from '@/ai/genkit';

async function runWithAuth<I, O>(flow: (input: I) => Promise<O>, input: I): Promise<O> {
    return ai.run(
        {
            auth: {apiKey: process.env.GEMINI_API_KEY!},
            context: {
                flow,
            },
        },
        async (ctx) => {
            return await ctx.flow(input);
        }
    );
}

export async function performSpeciesIdentification(
  photoDataUri: string
): Promise<{ success: boolean; data?: ScanResult; error?: string }> {

  if (!photoDataUri) {
    return { success: false, error: 'Image data is missing.' };
  }

  try {
    const speciesResult = await runWithAuth(identifyFishSpecies, { photoDataUri });
    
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
        const diseaseResult = await runWithAuth(detectFishDiseases, input);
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
    const result = await runWithAuth(chatAboutFish, input);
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
        const result = await runWithAuth(textToSpeech, input);
        return { success: true, audioDataUri: result.audioDataUri };
    } catch (e) {
        console.error('Text-to-Speech Error:', e);
        const errorMessage =
            e instanceof Error ? e.message : 'An unknown error occurred during TTS.';
        return { success: false, error: errorMessage };
    }
}
