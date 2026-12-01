'use server';
/**
 * @fileOverview Provides brief explanations for a given topic node in a knowledge graph.
 * Automatically falls back Gemini -> NVIDIA Nemotron -> Groq.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { generateStructuredWithFallback } from '@/ai/provider-router';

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

const provideBriefExplanationFlow = ai.defineFlow(
  {
    name: 'provideBriefExplanationFlow',
    inputSchema: ProvideBriefExplanationInputSchema,
    outputSchema: ProvideBriefExplanationOutputSchema,
  },
  async (input) => {
    const { data } = await generateStructuredWithFallback({
      prompt: `You are an expert educator providing concise explanations for complex concepts.

Provide a clear, practical explanation (around 50 words) for:
${input.topic}`,
      schema: ProvideBriefExplanationOutputSchema,
      schemaExample: `{"explanation": "A concise 45-60 word explanation of the concept."}`,
    });
    return data;
  }
);
