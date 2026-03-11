'use server';

/**
 * @fileOverview Visually assesses fish health from a photo using Gemini 1.5 Flash.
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
    name: z.string().describe("The name of the suspected disease or condition."),
    confidence: z.number().min(0).max(100).describe("The confidence level of this specific condition being present (0-100)."),
    visible_signs: z.array(z.string()).describe("A list of specific visual signs observed in the photo."),
    likely_causes: z.array(z.string()).describe("A list of common causes for this condition."),
    recommended_actions: z.array(z.string()).describe("A list of practical, beginner-friendly actions to take."),
});

const AnalyzeFishHealthOutputSchema = z.object({
    overall_health: z.object({
        status: z.enum(["Healthy", "Mild concern", "Moderate concern", "Serious concern"]).describe("The overall classification of the fish's visible health."),
        reason_summary: z.string().describe("A brief summary explaining the overall health status."),
    }),
    suspected_conditions: z.array(SuspectedConditionSchema).describe("A list of 0-3 likely visible diseases or conditions."),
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
        model: 'googleai/gemini-1.5-flash-latest',
        input: { schema: AnalyzeFishHealthInputSchema },
        output: { schema: AnalyzeFishHealthOutputSchema },
        prompt: `You are an aquatic veterinarian and experienced aquarium hobbyist. 

Look carefully for: white spots (Ich), fuzzy patches (fungus), holes, ulcers, red streaks; rotting/frayed fins, clamped fins; bloating, sunken belly, bent spine; rapid breathing, gasping at surface.

You must: 1) Classify overall visible health. 2) List 0-3 likely visible diseases or conditions. 3) Give practical care advice.

Safety rules: Never recommend human medicines or prescription-only drugs. Always include a disclaimer.

Species: {{{json species}}}
Photo: {{media url=photoDataUri}}`,
      });

      const { output } = await prompt(input);
      if (!output) {
          throw new Error("AI failed to return structured output.");
      }
      return output;
    }
  );
  return analyzeFishHealthFlow(input);
}
