/**
 * @fileOverview Shared schemas for the mind map and knowledge graph generation flow.
 */
import { z } from 'genkit';

const lowerLevel = z.preprocess(
  (val) => (typeof val === 'string' ? val.toLowerCase().trim() : val),
  z.enum(['beginner', 'intermediate', 'advanced'])
);

export const GenerateAiMindMapInputSchema = z.object({
  topic: z.string().describe('The topic to generate a knowledge graph for.'),
  documentContext: z
    .object({
      title: z.string(),
      content: z.string(),
    })
    .optional()
    .describe('Optional uploaded document text to ground the roadmap and graph.'),
});
export type GenerateAiMindMapInput = z.infer<
  typeof GenerateAiMindMapInputSchema
>;

export const ConceptLinkSchema = z.object({
  fromConcept: z.string().describe('Source concept name'),
  toConcept: z
    .string()
    .describe('Target concept name that builds on or connects to the source'),
  relationship: z
    .string()
    .nullish()
    .transform((v) => v || 'related')
    .describe(
      'Short 1-3 word relation label, e.g., prerequisite, enables, applies to'
    ),
});
export type ConceptLink = z.infer<typeof ConceptLinkSchema>;

export const LearningStepSchema = z.object({
  stepId: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined)
    .describe('Stable step identifier such as step-1, step-2'),
  title: z.string(),
  description: z.string(),
  level: lowerLevel
    .nullish()
    .transform((v) => v ?? undefined)
    .describe('Difficulty level of this roadmap step'),
  prerequisiteStepIds: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? undefined)
    .describe(
      'IDs of earlier steps (e.g., step-1) that are prerequisites for this step'
    ),
  keyConcepts: z.array(z.string()),
});
export type LearningStep = z.infer<typeof LearningStepSchema>;

export const LearningPathSchema = z.object({
  topic: z.string(),
  steps: z.array(LearningStepSchema),
  crossLinks: z
    .array(ConceptLinkSchema)
    .nullish()
    .transform((v) => v ?? undefined)
    .describe('Cross-concept prerequisite and conceptual links across steps'),
});
export type LearningPath = z.infer<typeof LearningPathSchema>;

export const GenerateAiMindMapOutputSchema = z.object({
  mindMap: z.string().describe('The generated mind map data as a JSON string.'),
});
export type GenerateAiMindMapOutput = z.infer<
  typeof GenerateAiMindMapOutputSchema
>;
