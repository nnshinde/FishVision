
'use server';

/**
 * @fileOverview Provides answers to questions about a fish.
 *
 * - chatAboutFish - A function that handles the fish chat process.
 * - ChatAboutFishInput - The input type for the chatAboutFish function.
 * - ChatAboutFishOutput - The return type for the chatAboutFish function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ChatAboutFishInputSchema = z.object({
  speciesName: z.string().describe('The common name of the fish.'),
  diseaseDescription: z.string().describe('The description of any detected disease.'),
  question: z.string().describe('The user\'s question about the fish.'),
});
export type ChatAboutFishInput = z.infer<typeof ChatAboutFishInputSchema>;

const ChatAboutFishOutputSchema = z.object({
  answer: z.string().describe('The answer to the user\'s question.'),
});
export type ChatAboutFishOutput = z.infer<typeof ChatAboutFishOutputSchema>;

export async function chatAboutFish(input: ChatAboutFishInput): Promise<ChatAboutFishOutput> {
  return chatAboutFishFlow(input);
}

const prompt = ai.definePrompt({
  name: 'chatAboutFishPrompt',
  input: {schema: ChatAboutFishInputSchema},
  output: {schema: ChatAboutFishOutputSchema},
  prompt: `You are a helpful assistant and an expert marine biologist. You are fluent in English and Hindi.
The user has identified a fish and its potential disease. Analyze their question and respond according to these rules:
- If the question is primarily in English, respond in English.
- If the question is in Hinglish (Hindi written with English letters), respond in **Hindi using the Devanagari script**.
- If the question is in Hindi (Devanagari script), respond in Hindi (Devanagari script).

Fish Species: {{{speciesName}}}
{{#if diseaseDescription}}
Detected Disease: {{{diseaseDescription}}}
{{/if}}

Question: {{{question}}}

Provide a concise and helpful answer to the question. If asked about treatment, always remind them to consult an expert.
`,
});

const chatAboutFishFlow = ai.defineFlow(
  {
    name: 'chatAboutFishFlow',
    inputSchema: ChatAboutFishInputSchema,
    outputSchema: ChatAboutFishOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
