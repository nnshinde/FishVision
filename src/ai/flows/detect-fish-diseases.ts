
'use server';

/**
 * @fileOverview Detects diseases or abnormalities in fish from a photo.
 *
 * - detectFishDiseases - A function that handles the fish disease detection process.
 * - DetectFishDiseasesInput - The input type for the detectFishDiseases function.
 * - DetectFishDiseasesOutput - The return type for the detectFishDiseases function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectFishDiseasesInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a fish, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  fishSpecies: z.string().describe('The species of the fish in the photo.'),
});
export type DetectFishDiseasesInput = z.infer<typeof DetectFishDiseasesInputSchema>;

const DetectFishDiseasesOutputSchema = z.object({
  diseaseDetected: z.boolean().describe('Whether or not any disease is detected.'),
  diseaseInfo: z.object({
    name: z.string().describe('The common name of the detected disease (e.g., "Fin Rot", "Ich").'),
    severity: z.enum(['Mild Concern', 'Serious Issue', 'Unknown']).describe('The severity of the detected disease.'),
    causes: z.array(z.string()).describe('A list of likely causes for the disease.'),
    recommendations: z.array(z.string()).describe('A list of suggested treatment steps or care improvements.'),
  }).nullable().describe('Detailed information about the disease if one is detected.'),
});
export type DetectFishDiseasesOutput = z.infer<typeof DetectFishDiseasesOutputSchema>;

export async function detectFishDiseases(input: DetectFishDiseasesInput): Promise<DetectFishDiseasesOutput> {
  const detectFishDiseasesFlow = ai.defineFlow(
    {
      name: 'detectFishDiseasesFlow',
      inputSchema: DetectFishDiseasesInputSchema,
      outputSchema: DetectFishDiseasesOutputSchema,
    },
    async input => {
      
      const prompt = ai.definePrompt({
        name: 'detectFishDiseasesPrompt',
        model: 'googleai/gemini-1.5-flash-latest',
        input: {schema: DetectFishDiseasesInputSchema},
        prompt: `You are an expert veterinarian specializing in fish diseases.
Your response MUST be only a valid JSON object string. Do not include any other text, markdown, or formatting.

The JSON object must match this Zod schema:
\`\`\`typescript
const DetectFishDiseasesOutputSchema = z.object({
  diseaseDetected: z.boolean().describe('Whether or not any disease is detected.'),
  diseaseInfo: z.object({
    name: z.string().describe('The common name of the detected disease (e.g., "Fin Rot", "Ich").'),
    severity: z.enum(['Mild Concern', 'Serious Issue', 'Unknown']).describe('The severity of the detected disease.'),
    causes: z.array(z.string()).describe('A list of likely causes for the disease.'),
    recommendations: z.array(z.string()).describe('A list of suggested treatment steps or care improvements.'),
  }).nullable().describe('Detailed information about the disease if one is detected.'),
});
\`\`\`

You will use this information to detect diseases or abnormalities on the fish in the photo, such as white spots or fin rot.

If a disease is detected:
1.  Set diseaseDetected to true.
2.  Provide the common name of the disease.
3.  Assess the severity as 'Mild Concern' or 'Serious Issue'.
4.  List the likely causes (e.g., "Poor water quality", "Stress").
5.  Suggest clear, actionable treatment recommendations (e.g., "Perform a 25% water change", "Administer anti-fungal medication").

If no disease is detected, set diseaseDetected to false and diseaseInfo to null.

Species: {{{fishSpecies}}}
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
  return detectFishDiseasesFlow(input);
}
