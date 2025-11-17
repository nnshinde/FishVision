
'use server';

/**
 * @fileOverview Checks the compatibility between multiple fish species.
 *
 * - checkFishCompatibility - A function that handles the compatibility check.
 * - CheckFishCompatibilityInput - The input type for the function.
 * - CheckFishCompatibilityOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const CheckFishCompatibilityInputSchema = z.object({
  species: z.array(z.string()).describe('An array of common names for the fish species to be checked.'),
});
export type CheckFishCompatibilityInput = z.infer<typeof CheckFishCompatibilityInputSchema>;

const CompatibilityResultSchema = z.object({
  fish1: z.string().describe('The common name of the first fish.'),
  fish2: z.string().describe('The common name of the second fish.'),
  compatibility: z.enum(['Compatible', 'Caution', 'Incompatible']).describe('The compatibility level between the two fish.'),
  reason: z.string().describe('A brief explanation for the compatibility rating (e.g., "Both are peaceful community fish" or "Aggressive towards smaller, long-finned species").'),
});

const CheckFishCompatibilityOutputSchema = z.object({
  compatibilityResults: z.array(CompatibilityResultSchema).describe('An array of compatibility results for each pair of fish.'),
  overallCompatibilitySummary: z.string().describe('A brief, one or two-sentence summary of the overall compatibility of the entire group of fish. Mention the most significant risk if one exists.'),
});
export type CheckFishCompatibilityOutput = z.infer<typeof CheckFishCompatibilityOutputSchema>;

export async function checkFishCompatibility(input: CheckFishCompatibilityInput): Promise<CheckFishCompatibilityOutput> {
  const checkFishCompatibilityFlow = ai.defineFlow(
    {
      name: 'checkFishCompatibilityFlow',
      inputSchema: CheckFishCompatibilityInputSchema,
      outputSchema: CheckFishCompatibilityOutputSchema,
    },
    async (input) => {
      const prompt = ai.definePrompt({
        name: 'checkFishCompatibilityPrompt',
        input: { schema: CheckFishCompatibilityInputSchema },
        output: { schema: CheckFishCompatibilityOutputSchema },
        prompt: `You are an expert aquarist specializing in fish compatibility.

    Your task is twofold:
    1. Analyze the compatibility for every unique pair of fish in the following list: {{{json species}}}.
    2. Provide a concise, overall summary of the group's compatibility.

    For each pair, determine the compatibility and provide a specific reason. The possible compatibility levels are:
    - 'Compatible': The fish can live together peacefully. (e.g., "Both are peaceful community fish of similar size.")
    - 'Caution': The fish might be compatible, but specific conditions must be met. Note the primary issue. (e.g., "Requires a large tank with hiding spots to reduce territorial aggression.")
    - 'Incompatible': The fish should not be kept together. State the primary reason clearly. (e.g., "Predator-prey relationship; the Oscar will eat the Neon Tetras.")

    For the overall summary, assess the entire group. If all pairs are compatible, state that. If there are issues, highlight the most significant risk or incompatibility that the user should be aware of. For example: "This group is generally compatible, but caution is needed with the Angelfish, which may become aggressive towards the smaller Guppies as it matures." or "This combination is not recommended due to the high aggression of the Jack Dempsey, which poses a threat to most other fish in the list."

    Return the results as a JSON object containing the array of individual compatibility checks and the overall summary.
    `,
      });

      const { output } = await prompt(input);
      return output!;
    }
  );
  return checkFishCompatibilityFlow(input);
}
