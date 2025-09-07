
'use server';
/**
 * @fileOverview Generates learning resources for a given topic.
 *
 * - generateLearningResources - A function that generates learning resources.
 */

import { ai } from '@/ai/genkit';
import {
  GenerateLearningResourcesInputSchema,
  GenerateLearningResourcesOutputSchema,
  type GenerateLearningResourcesInput,
  type GenerateLearningResourcesOutput,
} from '@/ai/schemas/learning-resources';

export async function generateLearningResources(
  input: GenerateLearningResourcesInput
): Promise<GenerateLearningResourcesOutput> {
  return generateLearningResourcesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateLearningResourcesPrompt',
  input: { schema: GenerateLearningResourcesInputSchema },
  output: { schema: GenerateLearningResourcesOutputSchema },
  prompt: `You are an expert curator of educational content. Your task is to find and list high-quality learning resources for the given topic.

  Provide a list of 3-5 learning resources. For each resource, provide the title, a brief description, a valid URL, the type of resource (one of 'course', 'video', 'article', 'book', 'documentation'), the difficulty level (one of 'beginner', 'intermediate', 'advanced'), an estimated duration if applicable (e.g., 6 weeks, 2.5 hours), and the source platform (e.g., Udemy, YouTube, Medium).

  Topic: {{{topic}}}
  
  Ensure the URLs are real and lead to relevant content. If you cannot find good resources, return an empty array.
`,
});

const generateLearningResourcesFlow = ai.defineFlow(
  {
    name: 'generateLearningResourcesFlow',
    inputSchema: GenerateLearningResourcesInputSchema,
    outputSchema: GenerateLearningResourcesOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await prompt(input);
      return output!;
    } catch (error) {
        console.error('Error generating learning resources:', error);
        // Return an empty array in case of an error from the AI model
        return { resources: [] };
    }
  }
);
