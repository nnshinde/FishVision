
'use server';

/**
 * @fileOverview Identifies fish species based on a textual description and generates images for them.
 *
 * - identifyByDescription - A function that handles fish identification from text.
 * - IdentifyByDescriptionInput - The input type for the identifyByDescription function.
 * - IdentifyByDescriptionOutput - The return type for the identifyByDescription function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifyByDescriptionInputSchema = z.object({
  description: z.string().describe('A textual description of a fish. Can be in English, Hindi, or Hinglish.'),
});
export type IdentifyByDescriptionInput = z.infer<typeof IdentifyByDescriptionInputSchema>;

const FishMatchSchema = z.object({
  commonName: z.string().describe('The common name of the fish.'),
  scientificName: z.string().describe('The scientific (Latin) name of the fish.'),
  imageUrl: z.string().describe('A data URI of a generated image of the fish.'),
});

const IdentifyByDescriptionOutputSchema = z.object({
  matches: z.array(FishMatchSchema).describe('Up to 2 possible fish species that match the description.'),
});
export type IdentifyByDescriptionOutput = z.infer<typeof IdentifyByDescriptionOutputSchema>;

export async function identifyByDescription(input: IdentifyByDescriptionInput): Promise<IdentifyByDescriptionOutput> {
  return identifyByDescriptionFlow(input);
}

const identifyByDescriptionFlow = ai.defineFlow(
  {
    name: 'identifyByDescriptionFlow',
    inputSchema: IdentifyByDescriptionInputSchema,
    outputSchema: IdentifyByDescriptionOutputSchema,
  },
  async (input) => {
    // Step 1: Identify potential fish species from the description.
    const identificationPrompt = ai.definePrompt({
        name: 'identifyFishFromDescription',
        input: { schema: z.object({ description: z.string() }) },
        output: { schema: z.object({
            guesses: z.array(z.object({
                commonName: z.string(),
                scientificName: z.string(),
            })).describe('Up to 2 possible fish species that match the description.'),
        })},
        prompt: `You are an expert aquarist. A user is describing a fish. Based on their description, identify up to 2 possible fish species. Provide the common and scientific names. The description is in English, Hindi, or Hinglish. Description: {{{description}}}`,
    });

    const { output: identificationResult } = await identificationPrompt(input);
    if (!identificationResult || identificationResult.guesses.length === 0) {
        throw new Error('Could not identify any fish from the description.');
    }

    // Step 2: Generate an image for each identified species.
    const matches = await Promise.all(
        identificationResult.guesses.map(async (guess) => {
            const imageGenPrompt = `A high-quality, photorealistic image of a single ${guess.commonName} fish. The fish should be the main focus, side-on, and clearly visible against a plain, light-colored background. No other fish or complex environment.`;
            
            const { media } = await ai.generate({
                model: 'googleai/imagen-2',
                prompt: imageGenPrompt,
            });

            if (!media?.url) {
                // Fallback or throw error. Here we'll skip this match.
                console.error(`Failed to generate image for ${guess.commonName}`);
                return null;
            }

            return {
                commonName: guess.commonName,
                scientificName: guess.scientificName,
                imageUrl: media.url,
            };
        })
    );
    
    // Filter out any null results from failed image generations
    const validMatches = matches.filter(match => match !== null) as z.infer<typeof FishMatchSchema>[];

    if (validMatches.length === 0) {
        throw new Error('Could not generate images for the identified fish.');
    }

    return { matches: validMatches };
  }
);
