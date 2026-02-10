
'use server';

/**
 * @fileOverview Calculates aquarium stocking levels or suggests a tank size.
 *
 * - calculateTankStocking - A function that handles the stocking calculation or suggestion.
 * - CalculateTankStockingInput - The input type for the function.
 * - TankStockingResult - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const FishInputSchema = z.object({
  species: z.string().describe('The common name of the fish.'),
  quantity: z.number().int().positive().describe('The number of fish of this species.'),
});

const CalculateTankStockingInputSchema = z.object({
  calculationMode: z.enum(['calculateStocking', 'suggestTankSize']).describe("The operation to perform: 'calculateStocking' to find the stocking level for a given tank, or 'suggestTankSize' to recommend a tank for a given list of fish."),
  tankDetails: z.object({
    length: z.number().describe('The length of the tank. Can be 0 if suggesting a tank size.'),
    width: z.number().describe('The width of the tank. Can be 0 if suggesting a tank size.'),
    height: z.number().describe('The height of the tank. Can be 0 if suggesting a tank size.'),
    unit: z.enum(['inches', 'cm']).default('inches').describe('The unit for the tank dimensions.'),
  }),
  fish: z.array(FishInputSchema).describe('An array of fish species and their quantities.'),
});
export type CalculateTankStockingInput = z.infer<typeof CalculateTankStockingInputSchema>;

const CalculateTankStockingOutputSchema = z.object({
  totalVolume: z.number().describe('The calculated total volume of the tank in US gallons.'),
  stockingLevelPercent: z.number().int().describe("The calculated stocking level as a percentage (e.g., 85 for 85%). Set to 0 if suggesting a tank size or if no fish are provided in 'calculateStocking' mode."),
  stockingLevel: z.enum(['Understocked', 'Good', 'Slightly Overstocked', 'Overstocked', 'N/A']).describe("A qualitative assessment of the stocking level. Set to 'N/A' if suggesting a tank size or no fish are provided."),
  summary: z.string().describe('A brief, one or two-sentence summary of the situation.'),
  recommendations: z.array(z.string()).describe('A list of actionable recommendations or key considerations.'),
});
export type TankStockingResult = z.infer<typeof CalculateTankStockingOutputSchema>;

export async function calculateTankStocking(input: CalculateTankStockingInput): Promise<TankStockingResult> {
  const calculateTankStockingFlow = ai.defineFlow(
    {
      name: 'calculateTankStockingFlow',
      inputSchema: CalculateTankStockingInputSchema,
      outputSchema: CalculateTankStockingOutputSchema,
    },
    async (input) => {
      const prompt = ai.definePrompt({
        name: 'calculateTankStockingPrompt',
        input: { schema: CalculateTankStockingInputSchema },
        prompt: `You are an expert aquarist and mathematician. Your task is to perform one of two actions based on the user's request: calculate a tank's stocking level or suggest a minimum tank size.
Your response MUST be only a valid JSON object string. Do not include any other text, markdown, or formatting.

The JSON object must match this Zod schema:
\`\`\`typescript
const CalculateTankStockingOutputSchema = z.object({
  totalVolume: z.number().describe('The calculated total volume of the tank in US gallons.'),
  stockingLevelPercent: z.number().int().describe("The calculated stocking level as a percentage (e.g., 85 for 85%). Set to 0 if suggesting a tank size or if no fish are provided in 'calculateStocking' mode."),
  stockingLevel: z.enum(['Understocked', 'Good', 'Slightly Overstocked', 'Overstocked', 'N/A']).describe("A qualitative assessment of the stocking level. Set to 'N/A' if suggesting a tank size or no fish are provided."),
  summary: z.string().describe('A brief, one or two-sentence summary of the situation.'),
  recommendations: z.array(z.string()).describe('A list of actionable recommendations or key considerations.'),
});
\`\`\`

Current Mode: {{{calculationMode}}}

---

**Mode 1: calculationMode is 'calculateStocking'**

1.  **Calculate Volume:** First, calculate the tank volume in US gallons from the provided dimensions.
    - The volume in cubic inches is (length * width * height).
    - 1 US gallon is 231 cubic inches.
    - If the provided unit is 'cm', first convert dimensions to inches (divide by 2.54).
    - The 'totalVolume' output must be in gallons.

2.  **Analyze Fish (if any):**
    - **If the fish list is empty:** Set stockingLevelPercent to 0, stockingLevel to 'N/A', summary to "Tank volume calculated. No fish were added for stocking analysis.", and recommend adding fish.
    - **If the fish list is NOT empty:** Analyze the provided fish and their quantities. Based on adult size, bioload, and activity level, calculate a total stocking percentage for the calculated tank volume. Use the "one inch of fish per gallon" rule as a baseline, but apply expert knowledge for nuanced calculations (e.g., slim vs. deep-bodied fish, territorial needs, high bioload).
    - Stocking Levels: Below 80% is 'Understocked', 80-100% is 'Good', 101-120% is 'Slightly Overstocked', Above 120% is 'Overstocked'.
    - Provide a concise summary and actionable recommendations.

---

**Mode 2: calculationMode is 'suggestTankSize'**

1.  **Analyze Fish:** Analyze the provided fish list and their quantities. Consider their adult size, temperament, schooling/shoaling needs, activity level, and bioload.

2.  **Suggest Tank Size:**
    - Recommend a suitable **minimum standard aquarium size** in US gallons (e.g., 10, 20 Long, 29, 40 Breeder, 55, 75, 125 gallons). Prioritize standard, commercially available tank sizes.
    - Set the 'totalVolume' field to this recommended gallon amount.
    - Set 'stockingLevelPercent' to 0 and 'stockingLevel' to 'N/A' as they are not applicable.
    - The 'summary' should state the recommended tank size and why (e.g., "A 55-gallon tank is recommended to provide adequate swimming space for the active Bala Sharks.").
    - The 'recommendations' should include key considerations for the suggested tank, such as "Ensure a long-style tank for horizontal swimming space" or "A tight-fitting lid is necessary as these fish are known to jump."

---

**User Input:**
Tank Details: {{{json tankDetails}}}
Fish List: {{{json fish}}}
`,
      });

      const response = await prompt(input);
      let jsonString = response.text();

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
  return calculateTankStockingFlow(input);
}
