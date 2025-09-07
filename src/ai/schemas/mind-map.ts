/**
 * @fileOverview Shared schemas for the mind map generation flow.
 */
import { z } from 'genkit';

export const GenerateAiMindMapInputSchema = z.object({
  topic: z.string().describe('The topic to generate a mind map for.'),
});
export type GenerateAiMindMapInput = z.infer<
  typeof GenerateAiMindMapInputSchema
>;

export const LearningStepSchema = z.object({
  title: z.string(),
  description: z.string(),
  keyConcepts: z.array(z.string()),
});

export const LearningPathSchema = z.object({
  topic: z.string(),
  steps: z.array(LearningStepSchema),
});
export type LearningPath = z.infer<typeof LearningPathSchema>;

export const GenerateAiMindMapOutputSchema = z.object({
  mindMap: z.string().describe('The generated mind map data as a JSON string.'),
});
export type GenerateAiMindMapOutput = z.infer<
  typeof GenerateAiMindMapOutputSchema
>;
