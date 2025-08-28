import { config } from 'dotenv';
config();

// IMPORTANT: All AI flow imports must be below the config() call.
import '@/ai/flows/identify-fish-species.ts';
import '@/ai/flows/detect-fish-diseases.ts';
import '@/ai/flows/chat-about-fish.ts';
import '@/ai/flows/text-to-speech.ts';
import '@/ai/flows/get-fish-profile.ts';
import '@/ai/flows/generate-fish-image.ts';
import '@/ai/flows/identify-by-description.ts';
