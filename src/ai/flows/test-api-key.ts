'use server';

/**
 * @fileOverview A simple flow to test if the Gemini API key is working.
 *
 * - testApiKey - A function that makes a simple call to the Gemini API.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// No input schema needed for this simple test.
const TestApiKeyOutputSchema = z.object({
    success: z.boolean(),
    message: z.string(),
});
export type TestApiKeyOutput = z.infer<typeof TestApiKeyOutputSchema>;


export async function testApiKey(): Promise<TestApiKeyOutput> {
  const testApiKeyFlow = ai.defineFlow(
    {
      name: 'testApiKeyFlow',
      inputSchema: z.void(), // No input
      outputSchema: TestApiKeyOutputSchema,
    },
    async () => {
      try {
        const { text } = await ai.generate({
          prompt: 'Please say the phrase "Hello World!" and nothing else.',
          config: {
            temperature: 0, // Make the response deterministic
          }
        });
    
        if (text && text.includes('Hello World!')) {
          return { success: true, message: `The AI responded: "${text.trim()}"` };
        } else if (text) {
          return { success: false, message: `The AI returned an unexpected response: "${text.trim()}". The key is likely valid, but the model may be misconfigured.` };
        } else {
          return { success: false, message: 'The AI returned an empty response. The key might be valid, but there could be another issue.' };
        }
      } catch (e: any) {
        console.error('API Key Test Error in Flow:', e);
        if (e.message.includes('API key not valid')) {
            return { success: false, message: `API Key Not Valid. Please check that you copied the entire key correctly into the .env file.` };
        }
        if (e.message.includes('permission to access')) {
            return { success: false, message: `API Key does not have permission. Please ensure the 'Generative Language API' is enabled for your key in the Google Cloud Console.` };
        }
        if (e.message.includes('400 Bad Request')) {
            return { success: false, message: `A "Bad Request" error occurred. This often means there is a mismatch between the library and the API version, not necessarily a problem with the API key itself. Error: ${e.message}` };
        }
        return { success: false, message: `An unexpected error occurred: ${e.message}` };
      }
    }
  );
  return testApiKeyFlow();
}
