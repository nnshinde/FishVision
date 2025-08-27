'use server';

/**
 * @fileOverview An AI agent for identifying fish species from an image and providing a preliminary health assessment.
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
  speciesGuess: z.object({
    commonName: z.string().describe('The common name of the fish.'),
    scientificName: z.string().describe('The scientific (Latin) name of the fish.'),
    confidenceLevel: z.number().describe('The confidence level of the identification (0-1).'),
    interestingFacts: z.array(z.string()).describe('A short list of 2-3 interesting, brief facts about the identified fish species.'),
  }).describe('The single most likely fish species identified.'),
  healthCheckRecommended: z.boolean().describe('Whether a follow-up health check is recommended based on visual indicators.')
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

You will use this information to identify the fish species from the provided photo. You will also do a quick preliminary check for any obvious signs of disease (like white spots, damaged fins, or unusual growths).

1.  Analyze the following image and provide the single most likely fish species match. For the match, provide its common name, its scientific (Latin) name, and a confidence level (0-1).
2.  Provide 2-3 brief, interesting facts about the identified fish. These should be fun and easily digestible for a hobbyist.
3.  Based on your visual check, set 'healthCheckRecommended' to true if you see any potential signs of disease or abnormalities. Otherwise, set it to false.

Photo: {{media url=photoDataUri}}

Ensure the output is structured according to the IdentifyFishSpeciesOutputSchema.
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
