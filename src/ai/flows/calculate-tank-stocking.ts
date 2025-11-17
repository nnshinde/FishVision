
'use server';

/**
 * @fileOverview Calculates aquarium stocking levels based on tank dimensions and fish species.
 *
 * - calculateTankStocking - A function that handles the stocking calculation.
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
  tankDetails: z.object({
    length: z.number().positive().describe('The length of the tank.'),
    width: z.number().positive().describe('The width of the tank.'),
    height: z.number().positive().describe('The height of the tank.'),
    unit: z.enum(['inches', 'cm']).default('inches').describe('The unit for the tank dimensions.'),
  }),
  fish: z.array(FishInputSchema).describe('An array of fish species and their quantities. Can be empty.'),
});
export type CalculateTankStockingInput = z.infer<typeof CalculateTankStockingInputSchema>;

const CalculateTankStockingOutputSchema = z.object({
  totalVolume: z.number().describe('The calculated total volume of the tank in gallons.'),
  stockingLevelPercent: z.number().int().describe('The calculated stocking level as a percentage (e.g., 85 for 85%). Set to 0 if no fish are provided.'),
  stockingLevel: z.enum(['Understocked', 'Good', 'Slightly Overstocked', 'Overstocked', 'N/A']).describe("A qualitative assessment of the stocking level. Set to 'N/A' if no fish are provided."),
  summary: z.string().describe('A brief, one-sentence summary of the stocking situation. If no fish, confirm volume calculation.'),
  recommendations: z.array(z.string()).describe('A list of actionable recommendations. If no fish, suggest adding some.'),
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
        output: { schema: CalculateTankStockingOutputSchema },
        prompt: `You are an expert aquarist and mathematician. Your task is to calculate an aquarium's stocking level.

      First, calculate the tank volume in US gallons. The volume in cubic inches is (length * width * height), and 1 US gallon is 231 cubic inches.
      If the provided unit is 'cm', first convert the dimensions to inches by dividing each dimension by 2.54.

      If the fish list is empty:
      - Calculate the totalVolume in gallons.
      - Set stockingLevelPercent to 0.
      - Set stockingLevel to 'N/A'.
      - Set the summary to "Tank volume calculated. No fish were added for stocking analysis."
      - Provide a recommendation like "You can now add fish to see the stocking level."

      If the fish list is NOT empty:
      - Analyze the provided fish list and their quantities.
      - Based on the adult size, bioload, and activity level of each species, calculate a total stocking percentage for the calculated tank volume. Use the general rule of "one inch of fish per gallon" as a baseline, but apply your expert knowledge for more nuanced calculations (e.g., slim-bodied vs. deep-bodied fish, territorial needs, bioload differences).
      - Below 80% is 'Understocked'.
      - 80-100% is 'Good'.
      - 101-120% is 'Slightly Overstocked'.
      - Above 120% is 'Overstocked'.
      - Provide a concise summary and actionable recommendations if the tank is overstocked (e.g., "Consider rehoming the Oscar or upgrading to a larger tank"). If stocking is good or understocked, provide a positive confirmation.

      The totalVolume output must always be in gallons.

      Tank Details: {{{json tankDetails}}}
      Fish List: {{{json fish}}}
      `,
      });

      const { output } = await prompt(input);
      return output!;
    }
  );
  return calculateTankStockingFlow(input);
}
