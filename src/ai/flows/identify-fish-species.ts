
'use server';

/**
 * @fileOverview An AI agent for identifying fish species from an image.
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

const PrimarySpeciesSchema = z.object({
  common_name: z.string().describe("The most likely common name of the fish. Set to 'Unknown' if not identifiable."),
  scientific_name: z.string().describe("The scientific name. Set to 'N/A' if unknown."),
  confidence: z.number().min(0).max(100).describe("The confidence level of the identification (0-100)."),
  key_visual_clues: z.array(z.string()).describe("A list of visual clues used for identification."),
});

const AlternativeMatchSchema = z.object({
  common_name: z.string().describe("The common name of an alternative match."),
  scientific_name: z.string().describe("The scientific name of the alternative match."),
  confidence: z.number().min(0).max(100).describe("The confidence level for this alternative match (0-100)."),
  why_considered: z.string().describe("A brief reason why this species was considered as an alternative."),
});

const IdentifyFishSpeciesOutputSchema = z.object({
  visual_analysis: z.string().describe("A step-by-step description of the visual features observed on the fish."),
  primary_species: PrimarySpeciesSchema,
  alternative_matches: z.array(AlternativeMatchSchema),
  notes_for_user: z.string().describe("A short, friendly note in simple English or Hinglish (max 2 sentences)."),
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
        model: 'googleai/gemini-1.5-flash-latest', // Use a vision-capable model
        prompt: `You are an expert aquarium fish identifier and taxonomist. Your task is to analyze the provided image and identify the fish. Follow these steps:

1.  **Visual Analysis:** First, in the 'visual_analysis' field, describe the key visual features of the fish. Note its body shape, fin structure, color patterns, and any distinct markings.
2.  **Identification:** Based on your analysis, provide the most likely species identification in the 'primary_species' field.
3.  **Alternatives:** If the identification is not certain, provide alternative species in the 'alternative_matches' field.

Carefully inspect: body shape, fin shape, color pattern, stripes/spots, mouth shape, eye position, tail type, and overall size relative to background. Assume this is a common aquarium fish unless the traits strongly suggest a wild species.

If the image does not clearly show a single fish (blurry, too dark, only tail, only water, etc.), set primary_species.common_name to "Unknown", set confidence to 0, and explain briefly in notes_for_user why identification is not reliable.

Respond strictly as valid JSON with this schema (no extra text):
\`\`\`json
{
  "visual_analysis": "string",
  "primary_species": {
    "common_name": "string",
    "scientific_name": "string",
    "confidence": 100,
    "key_visual_clues": ["string"]
  },
  "alternative_matches": [
    {
      "common_name": "string",
      "scientific_name": "string",
      "confidence": 100,
      "why_considered": "string"
    }
  ],
  "notes_for_user": "Short, friendly note in simple English or Hinglish (max 2 sentences)."
}
\`\`\`

Photo: {{media url=photoDataUri}}`,
      });

      const response = await prompt(input);
      let jsonString = response.text;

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
