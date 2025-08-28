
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

This is the context of the fish:
Fish Species: {{{speciesName}}}
{{#if diseaseDescription}}
Detected Disease: {{{diseaseDescription}}}
{{/if}}

This is the conversation history:
{{#if history}}
{{#each history}}
User: {{#if (eq this.role 'user')}}{{{this.content}}}{{/if}}
Assistant: {{#if (eq this.role 'assistant')}}{{{this.content}}}{{/if}}
{{/each}}
{{/if}}

This is the user's latest question:
Question: {{{question}}}

Provide a concise and helpful answer to the question based on the context and history. If asked about treatment, always remind them to consult an expert.
`,
  // The 'eq' helper must be registered to be used in the prompt.
  // Note: This is a simplified example. Production systems might need more robust helpers.
  helpers: {
    eq: (a: any, b: any) => a === b,
  }
});

const chatAboutFishFlow = ai.defineFlow(
  {
    name: 'chatAboutFishFlow',
    inputSchema: ChatAboutFishInputSchema,
    outputSchema: ChatAboutFishOutputSchema,
  },
  async input => {
    // To handle the logic correctly without a complex helper, we can format the history here.
    const historyForPrompt = input.history?.map(msg => {
        if (msg.role === 'user') return `User: ${msg.content}`;
        return `Assistant: ${msg.content}`;
    }).join('\n');


    // A different prompt that doesn't require a custom helper.
    const simplifiedPrompt = ai.definePrompt({
        name: 'chatAboutFishPromptSimplified',
        input: {schema: z.object({
            speciesName: z.string(),
            diseaseDescription: z.string(),
            question: z.string(),
            historyForPrompt: z.string().optional(),
        })},
        output: {schema: ChatAboutFishOutputSchema},
        prompt: `You are a helpful assistant and an expert marine biologist. You are fluent in English and Hindi.
The user has identified a fish and its potential disease. Analyze their question and respond according to these rules:
- If the question is primarily in English, respond in English.
- If the question is in Hinglish (Hindi written with English letters), respond in **Hindi using the Devanagari script**.
- If the question is in Hindi (Devanagari script), respond in Hindi (Devanagari script).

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
    
    const {output} = await simplifiedPrompt({
        ...input,
        historyForPrompt
    });

    return output!;
  }
);
