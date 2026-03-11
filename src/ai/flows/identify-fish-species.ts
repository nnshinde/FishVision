
'use server';

/**
 * @fileOverview An advanced AI agent for identifying fish species with detailed vision analysis.
 * Uses Gemini 2.0 Flash for maximum accuracy and speed in visual identification.
 *
 * - identifyFishSpecies - A function that handles the fish species identification process.
 * - IdentifyFishSpeciesInput - The input type for the function.
 * - IdentifyFishSpeciesOutput - The return type for the function.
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

const VisualAnalysisSchema = z.object({
    scene_description: z.string().describe("A clear overall description of the scene."),
    primary_subject_description: z.string().describe("Detailed description of the fish, markings, fins, and body shape."),
    setting: z.string().describe("The environment (e.g., home aquarium, professional tank, river, market)."),
    notable_details: z.string().optional().describe("Any unusual or specific details observed."),
});

const PrimarySpeciesSchema = z.object({
  common_name: z.string().describe("The most likely common name of the fish. Set to 'Unknown' if not identifiable."),
  scientific_name: z.string().describe("The scientific name. Set to 'N/A' if unknown."),
  confidence: z.number().min(0).max(100).describe("The confidence level of the identification (0-100)."),
  key_visual_clues: z.array(z.string()).describe("A list of the most critical visual clues from the image."),
});

const AlternativeMatchSchema = z.object({
  common_name: z.string().describe("The common name of an alternative match."),
  scientific_name: z.string().describe("The scientific name of the alternative match."),
  confidence: z.number().min(0).max(100).describe("The confidence level (0-100)."),
  why_considered: z.string().describe("A brief reason why this species was considered."),
});

const IdentifyFishSpeciesOutputSchema = z.object({
  visual_analysis: VisualAnalysisSchema,
  primary_species: PrimarySpeciesSchema,
  alternative_matches: z.array(AlternativeMatchSchema),
  notes_for_user: z.string().describe("A short, friendly note about the identification."),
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
        model: 'googleai/gemini-2.0-flash',
        input: { schema: IdentifyFishSpeciesInputSchema },
        output: { schema: IdentifyFishSpeciesOutputSchema },
        prompt: `You are an advanced vision AI model specialized in ichthyology.
        
        Analyze the uploaded image carefully and provide a structured assessment.
        
        1. **Scene Description:** Provide a clear overall description of the scene.
        2. **Fish Details:** Describe the primary subject in detail (colors, fin shape, size, unique markings).
        3. **Setting:** Identify if it is indoor/outdoor and the environment type.
        4. **Notable Details:** Mention any unusual elements (water clarity, lighting, behavior).
        
        Finally, identify the primary fish species and any alternatives. Be concise and precise.

        Photo: {{media url=photoDataUri}}`,
      });

      const { output } = await prompt(input);
      if (!output) {
          throw new Error("AI failed to return structured output.");
      }
      return output;
    }
  );
  return identifyFishSpeciesFlow(input);
}
