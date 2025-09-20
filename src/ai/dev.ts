import { config } from 'dotenv';
config();

// IMPORTANT: All AI flow imports must be below the config() call.
import '@/ai/flows/identify-fish-species.ts';
import '@/ai/flows/detect-fish-diseases.ts';
import '@/ai/flows/chat-about-fish.ts';
import '@/ai/flows/text-to-speech.ts';
import '@/ai/flows/get-fish-profile.ts';
import '@/ai/flows/get-example-fish-images.ts';
import '@/ai/flows/check-fish-compatibility.ts';
import '@/ai/flows/calculate-tank-stocking.ts';
