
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

const VisualAnalysisSchema = z.object({
    scene_description: z.string().describe("An overall one-sentence description of the image."),
    primary_subject_description: z.string().describe("A detailed description of the main fish's visual features (shape, color, fins, markings)."),
    visible_objects: z.array(z.string()).describe("A list of other distinct objects or elements visible in the image (e.g., plants, gravel, other fish)."),
    setting: z.string().describe("Analysis of the setting (e.g., 'Indoor aquarium', 'Outdoor pond', 'Fish market')."),
    notable_details: z.string().describe("Any other notable details or quality issues with the image (e.g., 'Image is slightly blurry', 'Fish is partially obscured')."),
});

const PrimarySpeciesSchema = z.object({
  common_name: z.string().describe("The most likely common name of the fish. Set to 'Unknown' if not identifiable."),
  scientific_name: z.string().describe("The scientific name. Set to 'N/A' if unknown."),
  confidence: z.number().min(0).max(100).describe("The confidence level of the identification (0-100)."),
  key_visual_clues: z.array(z.string()).describe("A list of the most critical visual clues from the image that led to this identification."),
});

const AlternativeMatchSchema = z.object({
  common_name: z.string().describe("The common name of an alternative match."),
  scientific_name: z.string().describe("The scientific name of the alternative match."),
  confidence: z.number().min(0).max(100).describe("The confidence level for this alternative match (0-100)."),
  why_considered: z.string().describe("A brief reason why this species was considered as an alternative."),
});

const IdentifyFishSpeciesOutputSchema = z.object({
  visual_analysis: VisualAnalysisSchema,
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
        model: 'googleai/gemini-1.5-flash-latest',
        prompt: `You are an expert aquarium fish identifier and taxonomist. Your task is to analyze the provided image and identify the fish.

Your analysis must be structured and methodical. Follow these steps:
1.  **Scene Description:** Provide a clear, one-sentence overall description of the scene.
2.  **Primary Subject Description:** Detail the main fish's features: body shape, fin structure, color patterns, and any distinct markings.
3.  **Visible Objects:** List other relevant objects in the scene (e.g., plants, gravel, equipment, other fish).
4.  **Setting Analysis:** Determine the environment (e.g., 'Indoor aquarium', 'Outdoor pond', 'Natural riverbed').
5.  **Notable Details:** Comment on image quality or anything unusual (e.g., 'Image is well-lit', 'Fish is partially hidden').
6.  **Identification:** Based on your analysis, provide the most likely species identification.
7.  **Alternatives:** If uncertain, list other possible species and explain why they were considered.

Assume this is a common aquarium fish unless traits strongly suggest a wild species.

If the image does not clearly show a single fish (e.g., it's blurry, too dark, or only shows a tail), set the primary_species.common_name to "Unknown" and briefly explain why identification isn't possible in the notes_for_user field.

Respond strictly as valid JSON with this schema (no extra text):
\`\`\`json
{
  "visual_analysis": {
    "scene_description": "string",
    "primary_subject_description": "string",
    "visible_objects": ["string"],
    "setting": "string",
    "notable_details": "string"
  },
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
