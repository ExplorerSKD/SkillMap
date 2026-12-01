/**
 * @fileOverview Shared schemas for AI Quiz generation and automatic evaluation.
 */
import { z } from 'genkit';

export const QuizDifficultySchema = z.preprocess(
  (val) => (typeof val === 'string' ? val.toLowerCase().trim() : val),
  z.enum(['beginner', 'intermediate', 'advanced'])
);
export type QuizDifficulty = z.infer<typeof QuizDifficultySchema>;

const QuestionTypeSchema = z.preprocess(
  (val) => (typeof val === 'string' ? val.toLowerCase().trim() : val),
  z.enum(['mcq', 'short_answer'])
);

export const GenerateQuizInputSchema = z.object({
  topic: z.string(),
  stepTitle: z.string(),
  stepDescription: z.string().optional(),
  keyConcepts: z.array(z.string()),
  difficulty: QuizDifficultySchema.default('intermediate'),
  questionCount: z.number().min(3).max(10).optional().default(5),
  sourceContent: z
    .string()
    .optional()
    .describe('Optional uploaded document excerpt to base quiz questions on'),
});
export type GenerateQuizInput = z.infer<typeof GenerateQuizInputSchema>;

export const QuizQuestionSchema = z.object({
  id: z.string(),
  type: QuestionTypeSchema,
  difficulty: QuizDifficultySchema,
  prompt: z.string().describe('Clear question stem'),
  options: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? undefined)
    .describe(
      'Exactly 4 choices when type is mcq; omit or empty for short_answer'
    ),
  correctOptionIndex: z
    .number()
    .nullish()
    .transform((v) => v ?? undefined)
    .describe('0-based index of the correct choice when type is mcq'),
  expectedAnswer: z
    .string()
    .describe('Concise model answer or rubric criteria for evaluation'),
  explanation: z
    .string()
    .describe('Clear explanation of why the answer is correct'),
  points: z
    .number()
    .nullish()
    .transform((v) => (typeof v === 'number' && v > 0 ? v : 10)),
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const GenerateQuizOutputSchema = z.object({
  quizTitle: z.string(),
  questions: z.array(QuizQuestionSchema),
});
export type GenerateQuizOutput = z.infer<typeof GenerateQuizOutputSchema>;

export const UserAnswerSubmissionSchema = z.object({
  questionId: z.string(),
  selectedOptionIndex: z.number().optional(),
  textAnswer: z.string().optional(),
});
export type UserAnswerSubmission = z.infer<typeof UserAnswerSubmissionSchema>;

export const EvaluateQuizInputSchema = z.object({
  topic: z.string(),
  stepTitle: z.string(),
  questions: z.array(QuizQuestionSchema),
  answers: z.array(UserAnswerSubmissionSchema),
});
export type EvaluateQuizInput = z.infer<typeof EvaluateQuizInputSchema>;

export const QuestionEvaluationSchema = z.object({
  questionId: z.string(),
  earnedPoints: z.number(),
  maxPoints: z.number(),
  status: z.enum(['correct', 'partial', 'incorrect']),
  feedback: z.string(),
  explanation: z.string(),
  correctAnswerDisplay: z.string(),
});
export type QuestionEvaluation = z.infer<typeof QuestionEvaluationSchema>;

export const EvaluateQuizOutputSchema = z.object({
  totalEarned: z.number(),
  totalPossible: z.number(),
  percentage: z.number(),
  passed: z.boolean(),
  overallFeedback: z.string(),
  results: z.array(QuestionEvaluationSchema),
});
export type EvaluateQuizOutput = z.infer<typeof EvaluateQuizOutputSchema>;
