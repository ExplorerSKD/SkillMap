'use server';
/**
 * @fileOverview Generates a mind map from a given topic using an LLM.
 *
 * - generateAiMindMap - A function that generates a mind map for a given topic.
 * - GenerateAiMindMapInput - The input type for the generateAiMindMap function.
 * - GenerateAiMindMapOutput - The return type for the generateAiMindMap function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {
  GenerateAiMindMapInputSchema,
  LearningPathSchema,
  type GenerateAiMindMapInput,
  type LearningPath,
} from '@/ai/schemas/mind-map';

export async function generateAiMindMap(
  input: GenerateAiMindMapInput
): Promise<LearningPath> {
  return generateAiMindMapFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateAiMindMapPrompt',
  input: {schema: GenerateAiMindMapInputSchema},
  output: {schema: LearningPathSchema},
  prompt: `You are an AI expert in creating structured learning paths. Your task is to generate a step-by-step mind map for the given topic.

  The path should be structured logically, starting from fundamentals and progressing to advanced concepts. Create 4-5 distinct steps.
  Each step should have a title, a brief description of what it covers, and 2-3 key concepts as bullet points.

  Topic: {{{topic}}}

  Format the output as a valid JSON object.
`,
});

const generateAiMindMapFlow = ai.defineFlow(
  {
    name: 'generateAiMindMapFlow',
    inputSchema: GenerateAiMindMapInputSchema,
    outputSchema: LearningPathSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
