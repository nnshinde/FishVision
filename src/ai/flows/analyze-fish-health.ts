
'use server';

/**
 * @fileOverview Visually assesses fish health from a photo.
 *
 * - analyzeFishHealth - A function that handles the fish health analysis.
 * - AnalyzeFishHealthInput - The input type for the function.
 * - AnalyzeFishHealthOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeFishHealthInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a single aquarium fish, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  species: z.object({
    common_name: z.string().describe("The common name of the fish."),
    scientific_name: z.string().describe("The scientific name of the fish."),
  }).describe("The species name (user-confirmed or user-entered).")
});
export type AnalyzeFishHealthInput = z.infer<typeof AnalyzeFishHealthInputSchema>;


const SuspectedConditionSchema = z.object({
    name: z.string().describe("The name of the suspected disease or condition. Should be 'uncertain' if evidence is weak."),
    confidence: z.number().min(0).max(100).describe("The confidence level of this specific condition being present (0-100)."),
    visible_signs: z.array(z.string()).describe("A list of specific visual signs observed in the photo that point to this condition."),
    likely_causes: z.array(z.string()).describe("A list of common causes for this condition (e.g., poor water quality, stress)."),
    recommended_actions: z.array(z.string()).describe("A list of practical, beginner-friendly actions to take."),
});

const AnalyzeFishHealthOutputSchema = z.object({
    species_used_for_assessment: z.object({
        common_name: z.string(),
        scientific_name: z.string(),
    }),
    overall_health: z.object({
        status: z.enum(["Healthy", "Mild concern", "Moderate concern", "Serious concern"]).describe("The overall classification of the fish's visible health."),
        reason_summary: z.string().describe("A brief summary explaining the overall health status."),
    }),
    suspected_conditions: z.array(SuspectedConditionSchema).describe("A list of 0-3 likely visible diseases or conditions. Should be an empty array if the fish appears healthy."),
    preventive_tips: z.array(z.string()).describe("A list of general preventive tips to maintain fish health."),
    disclaimer: z.string().describe("A mandatory disclaimer about consulting a professional."),
});
export type AnalyzeFishHealthOutput = z.infer<typeof AnalyzeFishHealthOutputSchema>;


export async function analyzeFishHealth(input: AnalyzeFishHealthInput): Promise<AnalyzeFishHealthOutput> {
  const analyzeFishHealthFlow = ai.defineFlow(
    {
      name: 'analyzeFishHealthFlow',
      inputSchema: AnalyzeFishHealthInputSchema,
      outputSchema: AnalyzeFishHealthOutputSchema,
    },
    async input => {
      
      const prompt = ai.definePrompt({
        name: 'analyzeFishHealthPrompt',
        model: 'googleai/gemini-1.5-flash-latest', // Use a vision-capable model
        prompt: `You are an aquatic veterinarian and experienced aquarium hobbyist. You receive: (1) A photo of a single aquarium fish. (2) The species name (user-confirmed or user-entered).

Your job is to visually assess ONLY what can be seen in the image and estimate health issues.

Look carefully for: white spots, fuzzy patches, holes, ulcers, red streaks; rotting/frayed fins, clamped fins; bloating, sunken belly, bent spine; rapid breathing, gasping at surface, abnormal posture or swimming; visible parasites or worms on skin/fins.

You must: 1) Classify overall visible health as one of: "Healthy", "Mild concern", "Moderate concern", "Serious concern". 2) List 0-3 likely visible diseases or conditions, but only if there are clear visual clues. 3) Give practical, beginner-friendly care advice based on aquarium practice (not human medicine).

Safety rules: If visual evidence is weak or ambiguous, be conservative and say "uncertain" in disease name and explain the doubt. Never recommend human medicines or prescription-only drugs. Always include a disclaimer to consult an aquatic vet or experienced fishkeeper before treatment.

Respond strictly as valid JSON:
\`\`\`json
{
  "species_used_for_assessment": {
    "common_name": "string",
    "scientific_name": "string"
  },
  "overall_health": {
    "status": "Healthy",
    "reason_summary": "string"
  },
  "suspected_conditions": [
    {
      "name": "string",
      "confidence": 100,
      "visible_signs": [
        "string"
      ],
      "likely_causes": [
        "string"
      ],
      "recommended_actions": [
        "string"
      ]
    }
  ],
  "preventive_tips": [
    "string"
  ],
  "disclaimer": "string"
}
\`\`\`

Here is the input:
Species: {{{json species}}}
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
  return analyzeFishHealthFlow(input);
}
