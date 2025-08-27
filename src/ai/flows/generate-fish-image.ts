'use server';

/**
 * @fileOverview Generates an image of a fish.
 *
 * - generateFishImage - A function that handles fish image generation.
 * - GenerateFishImageInput - The input type for the generateFishImage function.
 * - GenerateFishImageOutput - The return type for the generateFishImage function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const GenerateFishImageInputSchema = z.object({
  speciesName: z.string().describe('The common name of the fish.'),
});
export type GenerateFishImageInput = z.infer<typeof GenerateFishImageInputSchema>;

export const GenerateFishImageOutputSchema = z.object({
  imageUrl: z.string().describe('The URL of the generated image.'),
});
export type GenerateFishImageOutput = z.infer<typeof GenerateFishImageOutputSchema>;

export async function generateFishImage(input: GenerateFishImageInput): Promise<GenerateFishImageOutput> {
  return generateFishImageFlow(input);
}

const generateFishImageFlow = ai.defineFlow(
  {
    name: 'generateFishImageFlow',
    inputSchema: GenerateFishImageInputSchema,
    outputSchema: GenerateFishImageOutputSchema,
  },
  async ({ speciesName }) => {
    const prompt = `A high-quality, photorealistic image of a single ${speciesName} fish. The fish should be the main focus, side-on, and clearly visible. The background should be a beautiful, well-lit, natural freshwater aquarium environment with plants and rocks. No other fish in the image.`;

    const { media } = await ai.generate({
      model: 'googleai/imagen-4.0-fast-generate-001',
      prompt,
    });
    
    const imageUrl = media.url;
    if (!imageUrl) {
        throw new Error('Failed to generate image.');
    }

    return { imageUrl };
  }
);
