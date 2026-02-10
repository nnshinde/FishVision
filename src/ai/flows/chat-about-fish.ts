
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

const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

const ChatAboutFishInputSchema = z.object({
  speciesName: z.string().describe('The common name of the fish.'),
  diseaseDescription: z.string().describe('The description of any detected disease.'),
  question: z.string().describe("The user's current question about the fish."),
  history: z.array(ChatMessageSchema).optional().describe('The previous chat history.'),
});
export type ChatAboutFishInput = z.infer<typeof ChatAboutFishInputSchema>;

const ChatAboutFishOutputSchema = z.object({
  answer: z.string().describe("The answer to the user's question."),
});
export type ChatAboutFishOutput = z.infer<typeof ChatAboutFishOutputSchema>;

export async function chatAboutFish(input: ChatAboutFishInput): Promise<ChatAboutFishOutput> {
  const chatAboutFishFlow = ai.defineFlow(
    {
      name: 'chatAboutFishFlow',
      inputSchema: ChatAboutFishInputSchema,
      outputSchema: ChatAboutFishOutputSchema,
    },
    async input => {
      const historyForPrompt = input.history?.map(msg => {
          if (msg.role === 'user') return `User: ${msg.content}`;
          return `Assistant: ${msg.content}`;
      }).join('\n');

      const simplifiedPrompt = ai.definePrompt({
          name: 'chatAboutFishPromptSimplified',
          input: {schema: z.object({
              speciesName: z.string(),
              diseaseDescription: z.string(),
              question: z.string(),
              historyForPrompt: z.string().optional(),
          })},
          prompt: `You are a helpful assistant and an expert marine biologist. You are fluent in English and Hindi.
The user has identified a fish and its potential disease. Analyze their question and respond according to these rules:
- If the question is primarily in English, respond in English.
- If the question is in Hinglish (Hindi written with English letters), respond in **Hindi using the Devanagari script**.
- If the question is in Hindi (Devanagari script), respond in Hindi (Devanagari script).

Your response MUST be only a valid JSON object string. Do not include any other text, markdown, or formatting.

The JSON object must match this Zod schema:
\`\`\`typescript
const ChatAboutFishOutputSchema = z.object({
  answer: z.string().describe("The answer to the user's question."),
});
\`\`\`

This is the context of the fish:
Fish Species: {{{speciesName}}}
{{#if diseaseDescription}}
Detected Disease: {{{diseaseDescription}}}
{{/if}}

This is the conversation history:
{{{historyForPrompt}}}

This is the user's latest question:
User: {{{question}}}

Provide a concise and helpful answer to the question based on the context and history. If asked about treatment, always remind them to consult an expert.
`
      });
      
      const response = await simplifiedPrompt({
          ...input,
          historyForPrompt
      });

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
        // Fallback for simple text response if JSON parsing fails
        return { answer: jsonString };
      }
    }
  );
  return chatAboutFishFlow(input);
}
