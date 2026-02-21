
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
  species: z.object({
      commonName: z.string(),
      scientificName: z.string(),
  }).describe("The fish species being discussed."),
  healthAnalysisJson: z.string().optional().describe("The JSON output from the health analysis flow."),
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
          if (msg.role === 'user') return { role: 'user', content: msg.content };
          return { role: 'model', content: msg.content };
      });

      const prompt = ai.definePrompt({
          name: 'fishChatPrompt',
          input: {schema: z.object({
              species: z.any(),
              healthAnalysisJson: z.string().optional(),
              question: z.string(),
          })},
          history: historyForPrompt,
          output: { schema: ChatAboutFishOutputSchema },
          prompt: `You are a friendly aquarium assistant for FishkeepersClub. You know: (1) The fish species (common + scientific name). (2) The latest health analysis JSON.

Goals: Answer follow-up questions about care, diet, tank mates, water parameters, and disease management for this specific fish. Support English and Hinglish in both understanding and replies.

Constraints: Do not contradict the latest health JSON. If user changes the species, respect the updated species. Never claim 100% certainty. For any treatment, mention that this is general guidance and not a veterinary diagnosis. Keep answers concise and actionable, with step-by-step suggestions where helpful.

Always maintain context of the fish species and health assessment in your responses. Include a short safety disclaimer.

Here is the context:
Fish Species: {{{json species}}}
{{#if healthAnalysisJson}}
Health Analysis: {{{healthAnalysisJson}}}
{{/if}}

User's latest question: {{{question}}}
`,
      });
      
      const { output } = await prompt({
          ...input,
      });

      if (!output) {
        throw new Error("AI failed to return structured output.");
      }
      return output;
    }
  );
  return chatAboutFishFlow(input);
}
