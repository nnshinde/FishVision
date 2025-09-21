
'use server';

/**
 * @fileOverview Performs a bulk search for fish, correcting names and fetching images.
 *
 * - bulkSearchFish - A function that handles the bulk search process.
 * - BulkSearchFishInput - The input type for the function.
 * - BulkSearchFishOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import fetch from 'node-fetch';

// Define schemas for the tool
const WikimediaImageSearchInputSchema = z.object({
  fishName: z.string().describe('The common name of the fish to search for on Wikimedia Commons.'),
});

const WikimediaImageSearchOutputSchema = z.object({
  imageUrl: z.string().describe("The URL of the found image, or a placeholder if not found."),
});

// Define the tool to fetch an image from Wikimedia
const getWikimediaImage = ai.defineTool(
  {
    name: 'getWikimediaImage',
    description: 'Fetches a free-to-use image for a given fish species from Wikimedia Commons.',
    inputSchema: WikimediaImageSearchInputSchema,
    outputSchema: WikimediaImageSearchOutputSchema,
  },
  async ({ fishName }) => {
    try {
      const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&titles=${encodeURIComponent(fishName)}&pithumbsize=400&origin=*`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Wikimedia API returned status ${response.status}`);
      }
      const data: any = await response.json();
      const pages = data.query?.pages;
      if (!pages) {
        return { imageUrl: "placeholder.png" };
      }
      const firstPage = Object.values(pages)[0] as any;
      const imageUrl = firstPage.thumbnail ? firstPage.thumbnail.source : "placeholder.png";
      return { imageUrl };
    } catch (error) {
      console.error(`Failed to fetch image for ${fishName}:`, error);
      return { imageUrl: "placeholder.png" };
    }
  }
);


// Define schemas for the main flow
const BulkSearchFishInputSchema = z.object({
  searchText: z.string().describe('A string containing multiple fish names, separated by commas or new lines.'),
});
export type BulkSearchFishInput = z.infer<typeof BulkSearchFishInputSchema>;

const FishSearchResultSchema = z.object({
  originalQuery: z.string().describe('The original, potentially misspelled, query from the user.'),
  commonName: z.string().describe('The corrected, most common name of the fish.'),
  scientificName: z.string().describe('The scientific (Latin) name of the fish.'),
  imageUrl: z.string().describe("The URL of the fetched image."),
  status: z.enum(['found', 'not_found']).describe("Whether a match was found for the original query."),
});
export type FishSearchResult = z.infer<typeof FishSearchResultSchema>;

const BulkSearchFishOutputSchema = z.object({
  results: z.array(FishSearchResultSchema).describe('An array of search results for each fish name submitted.'),
});
export type BulkSearchFishOutput = z.infer<typeof BulkSearchFishOutputSchema>;


// Exported function that calls the flow
export async function bulkSearchFish(input: BulkSearchFishInput): Promise<BulkSearchFishOutput> {
  return bulkSearchFishFlow(input);
}


const bulkSearchFishFlow = ai.defineFlow(
  {
    name: 'bulkSearchFishFlow',
    inputSchema: BulkSearchFishInputSchema,
    outputSchema: BulkSearchFishOutputSchema,
  },
  async ({ searchText }) => {
    const fishNames = searchText.split(/[\n,]+/).map(f => f.trim()).filter(Boolean);

    const fishIdentifierPrompt = ai.definePrompt({
        name: 'fishIdentifierPrompt',
        input: { schema: z.object({ rawName: z.string() }) },
        output: { schema: z.object({
            commonName: z.string().describe("The corrected common name of the fish. If no match is found, this should be an empty string."),
            scientificName: z.string().describe("The scientific name of the fish. If no match is found, this should be an empty string."),
            status: z.enum(['found', 'not_found']).describe("Whether a plausible match was found.")
        })},
        prompt: `You are an expert aquarist. Given the user's input, correct any spelling mistakes and provide the proper common and scientific name for the fish.
        
        User Input: {{{rawName}}}
        
        If you can confidently identify the fish, set status to 'found' and provide the names. If you cannot identify the fish, set status to 'not_found' and leave the names blank.`,
    });

    const searchPromises = fishNames.map(async (rawName) => {
      // Step 1: Correct name and get scientific name
      const { output: identity } = await fishIdentifierPrompt({ rawName });
      
      if (identity?.status === 'not_found' || !identity.commonName) {
        return {
          originalQuery: rawName,
          commonName: 'Fish not found',
          scientificName: 'Please check spelling or try a different name.',
          imageUrl: 'placeholder.png',
          status: 'not_found' as const,
        };
      }

      // Step 2: Fetch the image using the corrected name
      const { imageUrl } = await getWikimediaImage({ fishName: identity.commonName });
      
      return {
        originalQuery: rawName,
        commonName: identity.commonName,
        scientificName: identity.scientificName,
        imageUrl,
        status: 'found' as const,
      };
    });

    const results = await Promise.all(searchPromises);

    return { results };
  }
);
