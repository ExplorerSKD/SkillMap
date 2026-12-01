/**
 * @fileOverview Shared schemas for the learning resources generation flow.
 */
import { z } from 'genkit';

const safeUrl = z.preprocess((val) => {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (!/^https?:\/\//i.test(trimmed) && trimmed.includes('.')) {
    return `https://${trimmed}`;
  }
  return trimmed;
}, z.string().url());

const lowerEnum = <T extends [string, ...string[]]>(values: T) =>
  z.preprocess(
    (val) => (typeof val === 'string' ? val.toLowerCase().trim() : val),
    z.enum(values)
  );

export const GenerateLearningResourcesInputSchema = z.object({
  topic: z.string().describe('The topic to generate learning resources for.'),
});
export type GenerateLearningResourcesInput = z.infer<
  typeof GenerateLearningResourcesInputSchema
>;

export const LearningResourceSchema = z.object({
  title: z.string(),
  description: z.string(),
  url: safeUrl,
  type: lowerEnum(['course', 'video', 'article', 'book', 'documentation']),
  level: lowerEnum(['beginner', 'intermediate', 'advanced']),
  duration: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined)
    .describe('e.g., 6 weeks, 2.5 hours'),
  source: z
    .string()
    .nullish()
    .transform((v) => v || 'Online')
    .describe('e.g., Udemy, LinkedIn Learning, Medium'),
});
export type LearningResource = z.infer<typeof LearningResourceSchema>;

export const GenerateLearningResourcesOutputSchema = z.object({
  resources: z.array(LearningResourceSchema),
});
export type GenerateLearningResourcesOutput = z.infer<
  typeof GenerateLearningResourcesOutputSchema
>;
