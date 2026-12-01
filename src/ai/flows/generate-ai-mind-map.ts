'use server';
/**
 * @fileOverview Generates a structured learning roadmap and prerequisite graph from a topic or document.
 * Automatically falls back Gemini -> NVIDIA Nemotron -> Groq.
 */

import { ai } from '@/ai/genkit';
import { generateStructuredWithFallback } from '@/ai/provider-router';
import {
  GenerateAiMindMapInputSchema,
  LearningPathSchema,
  type GenerateAiMindMapInput,
  type LearningPath,
} from '@/ai/schemas/mind-map';

const MIND_MAP_SCHEMA_EXAMPLE = `{
  "topic": "string",
  "steps": [
    {
      "stepId": "step-1",
      "title": "string",
      "description": "1-2 sentence overview",
      "level": "beginner" | "intermediate" | "advanced",
      "prerequisiteStepIds": ["step-1"],
      "keyConcepts": ["Concept A", "Concept B", "Concept C"]
    }
  ],
  "crossLinks": [
    {
      "fromConcept": "Concept A",
      "toConcept": "Concept D",
      "relationship": "prerequisite"
    }
  ]
}`;

export async function generateAiMindMap(
  input: GenerateAiMindMapInput
): Promise<LearningPath> {
  return generateAiMindMapFlow(input);
}

const generateAiMindMapFlow = ai.defineFlow(
  {
    name: 'generateAiMindMapFlow',
    inputSchema: GenerateAiMindMapInputSchema,
    outputSchema: LearningPathSchema,
  },
  async (input) => {
    const docSection = input.documentContext
      ? `\nGround the roadmap strictly in the student's uploaded study document below:\nDocument Title: ${input.documentContext.title}\nDocument Excerpt:\n${input.documentContext.content.slice(0, 14000)}\n`
      : '';

    const prompt = `You are an expert curriculum architect building a connected knowledge graph and prerequisite learning path.

Topic: ${input.topic}
${docSection}
Requirements:
1. Create 5 to 6 distinct, logically ordered learning steps progressing from foundational concepts to advanced mastery.
2. Assign each step a sequential stepId ("step-1", "step-2", ...), a clear title, a concise 1-2 sentence description, a lowercase difficulty level ("beginner", "intermediate", or "advanced"), and 3 to 4 keyConcepts.
3. For step-1, set prerequisiteStepIds to []. For every step after step-1, specify prerequisiteStepIds listing the exact earlier stepIds that must be understood first (for example ["step-1"] or ["step-1", "step-2"]).
4. Include 4 to 7 crossLinks connecting keyConcepts across different steps to show how ideas reinforce or depend on each other (each with fromConcept, toConcept, and a short 1-3 word relationship label like "prerequisite", "enables", "implements", or "optimizes").`;

    const { data } = await generateStructuredWithFallback({
      prompt,
      schema: LearningPathSchema,
      schemaExample: MIND_MAP_SCHEMA_EXAMPLE,
    });

    const normalizedSteps = data.steps.map((step, index) => ({
      ...step,
      stepId: step.stepId || `step-${index + 1}`,
      level:
        step.level ||
        (index < 2 ? 'beginner' : index < 4 ? 'intermediate' : 'advanced'),
    }));

    return {
      ...data,
      steps: normalizedSteps,
    };
  }
);
