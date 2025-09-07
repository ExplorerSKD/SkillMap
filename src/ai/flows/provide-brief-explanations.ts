'use server';

/**
 * @fileOverview A flow to provide brief explanations for a given topic node in a mind map.
 *
 * - provideBriefExplanation - A function that generates a brief explanation for a given topic node.
 * - ProvideBriefExplanationInput - The input type for the provideBriefExplanation function.
 * - ProvideBriefExplanationOutput - The return type for the provideBriefExplanation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ProvideBriefExplanationInputSchema = z.object({
  topic: z.string().describe('The topic or node for which an explanation is needed.'),
});
export type ProvideBriefExplanationInput = z.infer<
  typeof ProvideBriefExplanationInputSchema
>;

const ProvideBriefExplanationOutputSchema = z.object({
  explanation: z.string().describe('A brief explanation of the topic.'),
});
export type ProvideBriefExplanationOutput = z.infer<
  typeof ProvideBriefExplanationOutputSchema
>;

export async function provideBriefExplanation(
  input: ProvideBriefExplanationInput
): Promise<ProvideBriefExplanationOutput> {
  return provideBriefExplanationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'provideBriefExplanationPrompt',
  input: {schema: ProvideBriefExplanationInputSchema},
  output: {schema: ProvideBriefExplanationOutputSchema},
  prompt: `You are an expert in providing concise explanations for complex topics.

  Provide a brief explanation (around 50 words) for the following topic:

  {{topic}}`,
});

const provideBriefExplanationFlow = ai.defineFlow(
  {
    name: 'provideBriefExplanationFlow',
    inputSchema: ProvideBriefExplanationInputSchema,
    outputSchema: ProvideBriefExplanationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
