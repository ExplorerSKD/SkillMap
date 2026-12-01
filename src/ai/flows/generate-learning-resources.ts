'use server';
/**
 * @fileOverview Generates learning resources for a given topic.
 * Automatically falls back Gemini -> NVIDIA Nemotron -> Groq.
 */

import { ai } from '@/ai/genkit';
import { generateStructuredWithFallback } from '@/ai/provider-router';
import {
  GenerateLearningResourcesInputSchema,
  GenerateLearningResourcesOutputSchema,
  type GenerateLearningResourcesInput,
  type GenerateLearningResourcesOutput,
} from '@/ai/schemas/learning-resources';

const RESOURCES_SCHEMA_EXAMPLE = `{
  "resources": [
    {
      "title": "string",
      "description": "string",
      "url": "https://example.com/resource",
      "type": "course" | "video" | "article" | "book" | "documentation",
      "level": "beginner" | "intermediate" | "advanced",
      "duration": "optional string e.g. 2 hours",
      "source": "e.g. MDN, MIT OpenCourseWare, YouTube"
    }
  ]
}`;

export async function generateLearningResources(
  input: GenerateLearningResourcesInput
): Promise<GenerateLearningResourcesOutput> {
  return generateLearningResourcesFlow(input);
}

const generateLearningResourcesFlow = ai.defineFlow(
  {
    name: 'generateLearningResourcesFlow',
    inputSchema: GenerateLearningResourcesInputSchema,
    outputSchema: GenerateLearningResourcesOutputSchema,
  },
  async (input) => {
    try {
      const prompt = `You are an expert curator of educational content. List 3 to 5 high-quality, real learning resources for the topic below.

Topic: ${input.topic}

For each resource, include:
- title
- description (1-2 concise sentences)
- url (must start with https:// and point to a real well-known educational platform or official documentation)
- type (exact lowercase: "course", "video", "article", "book", or "documentation")
- level (exact lowercase: "beginner", "intermediate", or "advanced")
- duration (optional string such as "4 weeks" or "45 mins")
- source (platform or publisher name such as "Khan Academy", "Coursera", "YouTube", "MDN", "MIT OpenCourseWare")`;

      const { data } = await generateStructuredWithFallback({
        prompt,
        schema: GenerateLearningResourcesOutputSchema,
        schemaExample: RESOURCES_SCHEMA_EXAMPLE,
      });
      return data;
    } catch (error) {
      console.error('Error generating learning resources across all providers:', error);
      return { resources: [] };
    }
  }
);
