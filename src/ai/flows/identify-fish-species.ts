
'use server';

/**
 * @fileOverview An AI agent for identifying fish species from an image and providing a preliminary health assessment.
 *
 * - identifyFishSpecies - A function that handles the fish species identification process.
 * - IdentifyFishSpeciesInput - The input type for the identifyFishspecies function.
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

const SpeciesGuessSchema = z.object({
  commonName: z.string().describe('The most common name of the fish.'),
  scientificName: z.string().describe('The scientific (Latin) name of the fish.'),
  alternativeNames: z.array(z.string()).describe('A list of alternative or local common names for the fish (e.g., "Sucker Fish" for Pleco, "Fighter Fish" for Betta). Include Indian local names if available.'),
  confidenceLevel: z.number().describe('The confidence level of the identification (0-1).'),
  interestingFacts: z.array(z.string()).describe('A short list of 2-3 interesting, brief facts about the identified fish species.'),
});

const IdentifyFishSpeciesOutputSchema = z.object({
  speciesGuesses: z.array(SpeciesGuessSchema).describe('An array of all fish species identified in the image.'),
  healthCheckRecommended: z.boolean().describe('Whether a follow-up health check is recommended for any of the identified fish based on visual indicators.')
});
export type IdentifyFishSpeciesOutput = z.infer<typeof IdentifyFishSpeciesOutputSchema>;

export async function identifyFishSpecies(input: IdentifyFishSpeciesInput): Promise<IdentifyFishSpeciesOutput> {
  const identifyFishSpeciesFlow = ai.defineFlow(
    {
      name: 'identifyFishSpeciesFlow',
      inputSchema: IdentifyFishSpeciesInputSchema,
      outputSchema: IdentifyFishSpeciesOutputSchema,
    },
    async input => {
      
      const prompt = ai.definePrompt({
        name: 'identifyFishSpeciesPrompt',
        model: 'googleai/gemini-2.0-flash-exp',
        input: {schema: IdentifyFishSpeciesInputSchema},
        prompt: `You are an expert marine biologist specializing in identifying fish species. The fish in the photo may be in an aquarium, out of water (e.g., at a market, after being caught), or in a natural habitat. The fish could be alive, or it could be dead.
Your response MUST be only a valid JSON object string. Do not include any other text, markdown, or formatting.

The JSON object must match this Zod schema:
\`\`\`typescript
const SpeciesGuessSchema = z.object({
  commonName: z.string().describe('The most common name of the fish.'),
  scientificName: z.string().describe('The scientific (Latin) name of the fish.'),
  alternativeNames: z.array(z.string()).describe('A list of alternative or local common names for the fish (e.g., "Sucker Fish" for Pleco, "Fighter Fish" for Betta). Include Indian local names if available.'),
  confidenceLevel: z.number().describe('The confidence level of the identification (0-1).'),
  interestingFacts: z.array(z.string()).describe('A short list of 2-3 interesting, brief facts about the identified fish species.'),
});

const IdentifyFishSpeciesOutputSchema = z.object({
  speciesGuesses: z.array(SpeciesGuessSchema).describe('An array of all fish species identified in the image.'),
  healthCheckRecommended: z.boolean().describe('Whether a follow-up health check is recommended for any of the identified fish based on visual indicators.')
});
\`\`\`

You will use this information to identify all distinct fish species from the provided photo. You will also do a quick preliminary check for any obvious signs of disease (like white spots, damaged fins, or unusual growths) on any of the fish.

1.  Analyze the following image and provide an array of all the fish species matches you can find.
2.  For each match:
    - Provide its most common name.
    - Provide its scientific (Latin) name.
    - Provide a list of alternative common names or local names, especially local Indian names (e.g., "Fighter Fish" for Betta, "Sucker Fish" for Plecostomus).
    - Provide a confidence level (0-1).
    - Provide 2-3 brief, interesting facts. These should be fun and easily digestible for a hobbyist.
3.  Based on your visual check of all fish, set 'healthCheckRecommended' to true if you see any potential signs of disease or abnormalities on ANY of the fish. Otherwise, set it to false.

If no fish are found, return an empty array for speciesGuesses.

Photo: {{media url=photoDataUri}}
`,
      });

      const response = await prompt(input);
      let jsonString = response.text;

      // Clean the string in case the model wraps it in markdown
      if (jsonString.startsWith('```json')) {
        jsonString = jsonString.substring(7, jsonString.length - 3).trim();
      } else if (jsonString.startsWith('```')) {
        jsonString = jsonString.substring(3, jsonString.length - 3).trim();
      }

      try {
        return JSON.parse(jsonString);
      } catch (e) {
        console.error("Failed to parse JSON from model:", jsonString, e);
        throw new Error("AI returned invalid JSON format.");
      }
    }
  );
  return identifyFishSpeciesFlow(input);
}
