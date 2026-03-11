'use server';

/**
 * @fileOverview A simple flow to test if the Gemini API key is working with Gemini 2.0 Flash.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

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
      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'YOUR_API_KEY_HERE') {
        return { 
          success: false, 
          message: 'GEMINI_API_KEY is missing or not set in your .env file.' 
        };
      }

      try {
        const { text } = await ai.generate({
          model: 'googleai/gemini-2.0-flash',
          prompt: 'Please say "Hello World!"',
          config: {
            temperature: 0,
          }
        });
    
        if (text && text.toLowerCase().includes('hello world')) {
          return { success: true, message: `Success! Gemini 2.0 Flash is responding correctly.` };
        } else {
          return { success: false, message: 'The AI returned an empty or unexpected response.' };
        }
      } catch (e: any) {
        let errorMsg = e.message || 'An unknown error occurred.';
        
        if (errorMsg.includes('429') || errorMsg.includes('quota')) {
            errorMsg = 'API Key quota exceeded (429). Gemini 2.0 Flash has limited availability on free tiers.';
        } else if (errorMsg.includes('API key not valid')) {
            errorMsg = 'API Key Not Valid. Please check your .env file.';
        }
        
        return { success: false, message: `Test Failed: ${errorMsg}` };
      }
    }
  );
  return testApiKeyFlow();
}
