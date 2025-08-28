
'use server';

/**
 * @fileOverview Standardizes a fish name provided by a user.
 *
 * - standardizeFishName - A function that takes a colloquial or misspelled name and returns a standardized version.
 * - StandardizeFishNameInput - The input type for the standardizeFishName function.
 * - StandardizeFishNameOutput - The return type for the standardizeFishName function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const StandardizeFishNameInputSchema = z.object({
  userInput: z.string().describe('A user-provided fish name, which may be a common name, a nickname, or misspelled.'),
});
export type StandardizeFishNameInput = z.infer<typeof StandardizeFishNameInputSchema>;

const StandardizeFishNameOutputSchema = z.object({
  commonName: z.string().describe('The corrected, most common English name for the fish.'),
  scientificName: z.string().describe('The scientific (Latin) name for the fish.'),
});
export type StandardizeFishNameOutput = z.infer<typeof StandardizeFishNameOutputSchema>;

export async function standardizeFishName(input: StandardizeFishNameInput): Promise<StandardizeFishNameOutput> {
  return standardizeFishNameFlow(input);
}

const prompt = ai.definePrompt({
  name: 'standardizeFishNamePrompt',
  input: {schema: StandardizeFishNameInputSchema},
  output: {schema: StandardizeFishNameOutputSchema},
  prompt: `You are an expert ichthyologist. A user has provided a name for a fish, which might be a common name, a local nickname, or misspelled. Your task is to identify the fish and provide its most common, standardized English name and its scientific (Latin) name.

For example:
- If the input is "betta fish" or "siamese fighting fish", the output should be Common: "Betta", Scientific: "Betta splendens".
- If the input is "ostronaught fish" or "oscar", the output should be Common: "Oscar", Scientific: "Astronotus ocellatus".
- If the input is "sucker fish", the output should be Common: "Plecostomus", Scientific: "Hypostomus plecostomus".

User Input: {{{userInput}}}

Return only the standardized common name and the correct scientific name.
`,
});

const standardizeFishNameFlow = ai.defineFlow(
  {
    name: 'standardizeFishNameFlow',
    inputSchema: StandardizeFishNameInputSchema,
    outputSchema: StandardizeFishNameOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
