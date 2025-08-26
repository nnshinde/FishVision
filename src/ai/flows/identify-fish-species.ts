'use server';

/**
 * @fileOverview An AI agent for identifying fish species from an image.
 *
 * - identifyFishSpecies - A function that handles the fish species identification process.
 * - IdentifyFishSpeciesInput - The input type for the identifyFishSpecies function.
 * - IdentifyFishSpeciesOutput - The return type for the identifyFishSpecies function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IdentifyFishSpeciesInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a fish, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type IdentifyFishSpeciesInput = z.infer<typeof IdentifyFishSpeciesInputSchema>;

const IdentifyFishSpeciesOutputSchema = z.object({
  guesses: z.array(z.object({
    commonName: z.string().describe('The common name of the fish.'),
    scientificName: z.string().describe('The scientific (Latin) name of the fish.'),
    confidenceLevel: z.number().describe('The confidence level of the identification (0-1).'),
  })).describe('A list of the top 3 possible fish species identified, ordered by confidence.'),
});
export type IdentifyFishSpeciesOutput = z.infer<typeof IdentifyFishSpeciesOutputSchema>;

export async function identifyFishSpecies(input: IdentifyFishSpeciesInput): Promise<IdentifyFishSpeciesOutput> {
  return identifyFishSpeciesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'identifyFishSpeciesPrompt',
  input: {schema: IdentifyFishSpeciesInputSchema},
  output: {schema: IdentifyFishSpeciesOutputSchema},
  prompt: `You are an expert marine biologist specializing in identifying fish species.

You will use this information to identify the fish species from the provided photo.

Analyze the following image and provide the top 3 most likely fish species matches. For each match, provide its common name, its scientific (Latin) name, and a confidence level (0-1).

Photo: {{media url=photoDataUri}}

Ensure the output is structured according to the IdentifyFishSpeciesOutputSchema. Order the guesses from most to least confident.
`,
});

const identifyFishSpeciesFlow = ai.defineFlow(
  {
    name: 'identifyFishSpeciesFlow',
    inputSchema: IdentifyFishSpeciesInputSchema,
    outputSchema: IdentifyFishSpeciesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
