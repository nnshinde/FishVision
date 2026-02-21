
'use server';

/**
 * @fileOverview Generates a detailed care profile for a specific fish species.
 *
 * - getFishProfile - A function that handles fetching the fish profile.
 * - GetFishProfileInput - The input type for the getFishProfile function.
 * - GetFishProfileOutput - The return type for the getFishProfile function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetFishProfileInputSchema = z.object({
  speciesName: z.string().describe('The common name of the fish.'),
});
export type GetFishProfileInput = z.infer<typeof GetFishProfileInputSchema>;

const GetFishProfileOutputSchema = z.object({
  careLevel: z.enum(['Beginner', 'Intermediate', 'Expert', 'Unknown']).describe('The general difficulty of caring for this fish.'),
  temperament: z.enum(['Peaceful', 'Semi-aggressive', 'Aggressive', 'Unknown']).describe('The typical temperament of the fish.'),
  diet: z.string().describe('A brief description of the fish\'s ideal diet (e.g., "Omnivore, prefers flakes and live foods.").'),
  minTankSize: z.string().describe('The recommended minimum aquarium size (e.g., "20 gallons").'),
  temperatureRange: z.string().describe('The ideal water temperature range (e.g., "72-78°F").'),
  phRange: z.string().describe('The ideal pH range for the water (e.g., "6.5-7.5").'),
  tankMates: z.array(z.string()).describe('A list of 3-5 suitable tank mate species.'),
  summary: z.string().describe('A short, engaging paragraph summarizing the fish, its origin, and key characteristics.'),
});
export type GetFishProfileOutput = z.infer<typeof GetFishProfileOutputSchema>;

export async function getFishProfile(input: GetFishProfileInput): Promise<GetFishProfileOutput> {
  const getFishProfileFlow = ai.defineFlow(
    {
      name: 'getFishProfileFlow',
      inputSchema: GetFishProfileInputSchema,
      outputSchema: GetFishProfileOutputSchema,
    },
    async input => {
      const prompt = ai.definePrompt({
        name: 'getFishProfilePrompt',
        input: {schema: GetFishProfileInputSchema},
        output: { schema: GetFishProfileOutputSchema },
        prompt: `You are a helpful assistant and an expert aquarist.
      
    Generate a detailed care and information profile for the following fish species: {{{speciesName}}}.

    Provide a list of 3-5 suitable tank mates.

    Provide all other information in a structured format. Be concise and use standard units (gallons, Fahrenheit).
    `,
      });
      
      const { output } = await prompt(input);
      if (!output) {
        throw new Error("AI failed to return structured output.");
      }
      return output;
    }
  );
  return getFishProfileFlow(input);
}
