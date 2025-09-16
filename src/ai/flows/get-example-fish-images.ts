
'use server';

/**
 * @fileOverview Generates example images of a given fish species.
 *
 * - getExampleFishImages - A function that handles generating example fish images.
 * - GetExampleFishImagesInput - The input type for the function.
 * - GetExampleFishImagesOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetExampleFishImagesInputSchema = z.object({
  speciesName: z.string().describe('The common name of the fish.'),
});
export type GetExampleFishImagesInput = z.infer<typeof GetExampleFishImagesInputSchema>;

const GetExampleFishImagesOutputSchema = z.object({
  imageUrls: z.array(z.string()).describe('An array of 3 data URIs for the generated images.'),
});
export type GetExampleFishImagesOutput = z.infer<typeof GetExampleFishImagesOutputSchema>;

export async function getExampleFishImages(input: GetExampleFishImagesInput): Promise<GetExampleFishImagesOutput> {
  return getExampleFishImagesFlow(input);
}

const getExampleFishImagesFlow = ai.defineFlow(
  {
    name: 'getExampleFishImagesFlow',
    inputSchema: GetExampleFishImagesInputSchema,
    outputSchema: GetExampleFishImagesOutputSchema,
  },
  async ({speciesName}) => {
    
    // Generate 3 images in parallel
    const imagePromises = Array(3).fill(null).map((_, index) => {
        let prompt;
        switch(index) {
            case 0:
                prompt = `A photorealistic, high-resolution image of a healthy ${speciesName} fish in a clear, well-lit aquarium. Side view.`;
                break;
            case 1:
                prompt = `A vibrant, detailed photo of a ${speciesName} swimming near aquarium plants.`;
                break;
            case 2:
                prompt = `A close-up photograph showing the distinct patterns and colors of a ${speciesName}.`;
                break;
            default:
                prompt = `A beautiful photo of a ${speciesName}.`;
        }
        return ai.generate({
            model: 'googleai/imagen-4.0-fast-generate-001',
            prompt: prompt,
        });
    });

    const results = await Promise.all(imagePromises);
    
    const imageUrls = results.map(result => {
        const media = result.media
        if (!media || !media.url) {
            throw new Error('Image generation failed to return a valid URL.');
        }
        return media.url;
    });

    return { imageUrls };
  }
);
