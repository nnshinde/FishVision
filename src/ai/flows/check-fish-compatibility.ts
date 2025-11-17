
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
});
export type CheckFishCompatibilityOutput = z.infer<typeof CheckFishCompatibilityOutputSchema>;

export async function checkFishCompatibility(input: CheckFishCompatibilityInput): Promise<CheckFishCompatibilityOutput> {
  return checkFishCompatibilityFlow(input);
}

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

    Analyze the compatibility for every unique pair of fish in the following list: {{{json species}}}.

    For each pair, determine the compatibility and provide a concise reason. The possible compatibility levels are:
    - 'Compatible': The fish can live together peacefully.
    - 'Caution': The fish might be compatible, but specific conditions must be met (e.g., large tank, specific gender ratios). Note any potential issues.
    - 'Incompatible': The fish should not be kept together due to aggression, differing water parameter needs, or predator-prey relationships.

    Return the results as an array of compatibility checks.
    `,
    });

    const { output } = await prompt(input);
    return output!;
  }
);
