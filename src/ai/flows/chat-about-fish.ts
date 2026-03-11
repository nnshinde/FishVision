'use server';

/**
 * @fileOverview Provides answers to questions about a fish using Gemini 1.5 Flash.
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
          model: 'googleai/gemini-1.5-flash-latest',
          input: {schema: z.object({
              species: z.any(),
              healthAnalysisJson: z.string().optional(),
              question: z.string(),
          })},
          history: historyForPrompt,
          output: { schema: ChatAboutFishOutputSchema },
          prompt: `You are a friendly aquarium assistant for FishkeepersClub. 

Goals: Answer questions about care, diet, tank mates, water parameters, and health.

Constraints: Do not contradict the health analysis if provided. Always maintain context. Include a short safety disclaimer.

Context:
Fish Species: {{{json species}}}
Health Analysis: {{{healthAnalysisJson}}}

User Question: {{{question}}}
`,
      });
      
      const { output } = await prompt(input);
      if (!output) {
        throw new Error("AI failed to return structured output.");
      }
      return output;
    }
  );
  return chatAboutFishFlow(input);
}
