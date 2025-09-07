/**
 * @fileOverview Shared schemas for the learning resources generation flow.
 */
import { z } from 'genkit';

export const GenerateLearningResourcesInputSchema = z.object({
  topic: z.string().describe('The topic to generate learning resources for.'),
});
export type GenerateLearningResourcesInput = z.infer<
  typeof GenerateLearningResourcesInputSchema
>;

export const LearningResourceSchema = z.object({
  title: z.string(),
  description: z.string(),
  url: z.string().url(),
  type: z.enum(['course', 'video', 'article', 'book', 'documentation']),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  duration: z.string().optional().describe('e.g., 6 weeks, 2.5 hours'),
  source: z.string().describe('e.g., Udemy, LinkedIn Learning, Medium'),
});
export type LearningResource = z.infer<typeof LearningResourceSchema>;

export const GenerateLearningResourcesOutputSchema = z.object({
  resources: z.array(LearningResourceSchema),
});
export type GenerateLearningResourcesOutput = z.infer<
  typeof GenerateLearningResourcesOutputSchema
>;
