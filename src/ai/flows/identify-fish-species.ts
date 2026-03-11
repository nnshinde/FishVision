
'use server';

/**
 * @fileOverview An advanced AI agent for identifying fish species with detailed vision analysis.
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
    visible_objects: z.array(z.string()).describe("A list of all visible objects in the image."),
    visible_text: z.string().optional().describe("Any visible text found in the image, transcribed exactly."),
    people_detected: z.string().optional().describe("Description of any people detected, including clothing and actions."),
    setting: z.string().describe("The setting (indoor/outdoor, environment type)."),
    notable_details: z.string().describe("Any notable details or unusual elements observed."),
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
        model: 'googleai/gemini-1.5-pro',
        input: { schema: IdentifyFishSpeciesInputSchema },
        output: { schema: IdentifyFishSpeciesOutputSchema },
        prompt: `You are an advanced vision AI model specialized in ichthyology.
        
        Analyze the uploaded image carefully and provide a structured assessment.
        
        1. **Scene Description:** Provide a clear overall description of the scene.
        2. **Visible Objects:** List all distinct objects visible (e.g., specific plants, equipment, substrate).
        3. **Visible Text:** Transcribe any text exactly as shown in the image.
        4. **People:** Describe any people detected (clothing, actions, approx age).
        5. **Setting:** Identify if it is indoor/outdoor and the environment type (e.g., home aquarium, professional tank, river, market).
        6. **Notable Details:** Mention any unusual or specific details (e.g., specific markings on the fish, water clarity, lighting issues).
        
        Finally, identify the primary fish species and any alternatives. Be concise and precise. If something is unclear, state that it appears unclear instead of guessing.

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
