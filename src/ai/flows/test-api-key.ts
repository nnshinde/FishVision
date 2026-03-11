
'use server';

/**
 * @fileOverview A simple flow to test if the Gemini API key is working.
 *
 * - testApiKey - A function that makes a simple call to the Gemini API.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const TestApiKeyOutputSchema = z.object({
    success: z.boolean(),
    message: z.string(),
});
export type TestApiKeyOutput = z.infer<typeof TestApiKeyOutputSchema>;

export async function testApiKey(): Promise<TestApiKeyOutput> {
  const testApiKeyFlow = ai.defineFlow(
    {
      name: 'testApiKeyFlow',
      inputSchema: z.void(),
      outputSchema: TestApiKeyOutputSchema,
    },
    async () => {
      // First, check if the key is even present in the environment
      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'YOUR_API_KEY_HERE') {
        return { 
          success: false, 
          message: 'GEMINI_API_KEY is missing or not set in your .env file. Please get a key from https://aistudio.google.com/app/apikey and add it to your .env file.' 
        };
      }

      try {
        const { text } = await ai.generate({
          model: 'googleai/gemini-2.0-flash',
          prompt: 'Please say the phrase "Hello World!" and nothing else.',
          config: {
            temperature: 0,
          }
        });
    
        if (text && text.toLowerCase().includes('hello world')) {
          return { success: true, message: `Success! The AI responded: "${text.trim()}". Your API key is working correctly.` };
        } else if (text) {
          return { success: false, message: `The AI returned an unexpected response: "${text.trim()}". The key is likely valid, but the model behavior is unexpected.` };
        } else {
          return { success: false, message: 'The AI returned an empty response. The key might be valid, but there could be a service issue.' };
        }
      } catch (e: any) {
        console.error('API Key Test Error:', e);
        let errorMsg = e.message || 'An unknown error occurred.';
        
        if (errorMsg.includes('API key not valid')) {
            errorMsg = 'API Key Not Valid. Please double-check the key in your .env file.';
        } else if (errorMsg.includes('permission to access')) {
            errorMsg = 'API Key lacks permission. Ensure "Generative Language API" is enabled in Google Cloud.';
        } else if (errorMsg.includes('429') || errorMsg.includes('quota')) {
            errorMsg = 'API Key quota exceeded or rate limited. Please wait a moment.';
        }
        
        return { success: false, message: `Test Failed: ${errorMsg}` };
      }
    }
  );
  return testApiKeyFlow();
}
