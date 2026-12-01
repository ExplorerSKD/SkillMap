'use server';
/**
 * @fileOverview Genkit flows for generating mixed MCQ/short-answer quizzes and automatically evaluating student responses.
 * Automatically falls back Gemini -> NVIDIA Nemotron -> Groq.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { generateStructuredWithFallback } from '@/ai/provider-router';
import {
  EvaluateQuizInputSchema,
  EvaluateQuizOutputSchema,
  GenerateQuizInputSchema,
  GenerateQuizOutputSchema,
  type EvaluateQuizInput,
  type EvaluateQuizOutput,
  type GenerateQuizInput,
  type GenerateQuizOutput,
  type QuestionEvaluation,
} from '@/ai/schemas/quiz';

const GENERATE_QUIZ_SCHEMA_EXAMPLE = `{
  "quizTitle": "string",
  "questions": [
    {
      "id": "q-1",
      "type": "mcq",
      "difficulty": "intermediate",
      "prompt": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctOptionIndex": 0,
      "expectedAnswer": "Option A",
      "explanation": "Why Option A is right",
      "points": 10
    },
    {
      "id": "q-2",
      "type": "short_answer",
      "difficulty": "intermediate",
      "prompt": "Open-ended question text",
      "options": [],
      "expectedAnswer": "1-3 sentence reference answer",
      "explanation": "Key concept explanation",
      "points": 10
    }
  ]
}`;

const ShortAnswerGradeOutputSchema = z.object({
  grades: z.array(
    z.object({
      questionId: z.string(),
      earnedPoints: z.number(),
      status: z.enum(['correct', 'partial', 'incorrect']),
      feedback: z.string(),
    })
  ),
});

const GRADE_SCHEMA_EXAMPLE = `{
  "grades": [
    {
      "questionId": "q-2",
      "earnedPoints": 8,
      "status": "correct" | "partial" | "incorrect",
      "feedback": "1-2 sentences of specific feedback"
    }
  ]
}`;

export async function generateStepQuiz(
  input: GenerateQuizInput
): Promise<GenerateQuizOutput> {
  return generateStepQuizFlow(input);
}

export async function evaluateQuizAnswers(
  input: EvaluateQuizInput
): Promise<EvaluateQuizOutput> {
  return evaluateQuizAnswersFlow(input);
}

const generateStepQuizFlow = ai.defineFlow(
  {
    name: 'generateStepQuizFlow',
    inputSchema: GenerateQuizInputSchema,
    outputSchema: GenerateQuizOutputSchema,
  },
  async (input) => {
    const questionCount = input.questionCount ?? 5;
    const difficulty = input.difficulty ?? 'intermediate';
    const docBlock = input.sourceContent
      ? `\nBase your questions specifically on this uploaded study material:\n${input.sourceContent.slice(0, 18000)}\n`
      : '';

    const prompt = `You are an expert educator creating a formative assessment for a student.

Topic: ${input.topic}
Module / Step: ${input.stepTitle}
${input.stepDescription ? `Step Summary: ${input.stepDescription}\n` : ''}Key Concepts: ${input.keyConcepts.join(', ')}
Target Difficulty: ${difficulty}
Question Count: ${questionCount}
${docBlock}
Instructions:
1. Generate exactly ${questionCount} questions that test real understanding rather than trivia.
2. Include BOTH multiple-choice ("mcq") and open-ended ("short_answer") questions:
   - Roughly 60% "mcq" (at least 2 MCQs) and 40% "short_answer" (at least 1 or 2 short-answer questions).
3. For every "mcq" question:
   - Provide exactly 4 plausible options in "options".
   - Set "correctOptionIndex" to 0, 1, 2, or 3.
   - Set "expectedAnswer" to the exact text of the correct option.
4. For every "short_answer" question:
   - Set "options" to [] and omit "correctOptionIndex".
   - Provide a clear 1-3 sentence model answer / grading rubric in "expectedAnswer".
5. Set each question's "id" sequentially ("q-1", "q-2", ...), "difficulty" to "${difficulty}", "points" to 10, and provide a helpful "explanation".`;

    const { data } = await generateStructuredWithFallback({
      prompt,
      schema: GenerateQuizOutputSchema,
      schemaExample: GENERATE_QUIZ_SCHEMA_EXAMPLE,
    });

    const sanitizedQuestions = data.questions.map((q, index) => ({
      ...q,
      id: q.id || `q-${index + 1}`,
      points: q.points > 0 ? q.points : 10,
      options: q.type === 'mcq' ? (q.options ?? []).slice(0, 4) : [],
      correctOptionIndex:
        q.type === 'mcq'
          ? Math.max(
              0,
              Math.min(
                q.correctOptionIndex ?? 0,
                Math.max(0, (q.options?.length ?? 1) - 1)
              )
            )
          : undefined,
    }));

    return {
      quizTitle: data.quizTitle || `${input.stepTitle} Assessment`,
      questions: sanitizedQuestions,
    };
  }
);

const evaluateQuizAnswersFlow = ai.defineFlow(
  {
    name: 'evaluateQuizAnswersFlow',
    inputSchema: EvaluateQuizInputSchema,
    outputSchema: EvaluateQuizOutputSchema,
  },
  async (input) => {
    const answerMap = new Map(
      input.answers.map((a) => [a.questionId, a])
    );

    const shortAnswerItems = input.questions
      .filter((q) => q.type === 'short_answer')
      .map((q) => {
        const sub = answerMap.get(q.id);
        return {
          questionId: q.id,
          prompt: q.prompt,
          expectedAnswer: q.expectedAnswer,
          explanation: q.explanation,
          maxPoints: q.points || 10,
          studentAnswer: (sub?.textAnswer ?? '').trim() || '(No answer provided)',
        };
      });

    const aiGradesMap = new Map<
      string,
      {
        earnedPoints: number;
        status: 'correct' | 'partial' | 'incorrect';
        feedback: string;
      }
    >();

    if (shortAnswerItems.length > 0) {
      const itemsPrompt = shortAnswerItems
        .map(
          (item) =>
            `- ID: ${item.questionId}\n  Question: ${item.prompt}\n  Expected Answer: ${item.expectedAnswer}\n  Max Points: ${item.maxPoints}\n  Student Answer: ${item.studentAnswer}`
        )
        .join('\n');

      const prompt = `You are grading short-answer student responses for "${input.topic}" (Module: ${input.stepTitle}).

Evaluate each student answer fairly against the expected answer/rubric:
- Full understanding (even if worded differently): full maxPoints, status "correct".
- Partially right or missing key nuance: partial points (between 3 and maxPoints - 2), status "partial".
- Blank, off-topic, or fundamentally wrong: 0 points, status "incorrect".

Provide 1-2 sentences of specific, constructive feedback for each item.

Items to grade:
${itemsPrompt}`;

      const { data } = await generateStructuredWithFallback({
        prompt,
        schema: ShortAnswerGradeOutputSchema,
        schemaExample: GRADE_SCHEMA_EXAMPLE,
      });

      for (const grade of data.grades) {
        aiGradesMap.set(grade.questionId, grade);
      }
    }

    const results: QuestionEvaluation[] = input.questions.map((q) => {
      const maxPoints = q.points || 10;
      const sub = answerMap.get(q.id);

      if (q.type === 'mcq') {
        const options = q.options ?? [];
        const correctIdx = q.correctOptionIndex ?? 0;
        const correctText = options[correctIdx] ?? q.expectedAnswer;
        const selectedIdx = sub?.selectedOptionIndex;
        const isCorrect =
          typeof selectedIdx === 'number' && selectedIdx === correctIdx;

        return {
          questionId: q.id,
          earnedPoints: isCorrect ? maxPoints : 0,
          maxPoints,
          status: isCorrect ? 'correct' : 'incorrect',
          feedback: isCorrect
            ? 'Correct choice selected.'
            : typeof selectedIdx === 'number' && options[selectedIdx]
            ? `You selected "${options[selectedIdx]}". The correct answer is "${correctText}".`
            : `No option selected. The correct answer is "${correctText}".`,
          explanation: q.explanation,
          correctAnswerDisplay: correctText,
        };
      }

      const graded = aiGradesMap.get(q.id);
      const earned = graded
        ? Math.max(0, Math.min(maxPoints, Math.round(graded.earnedPoints)))
        : 0;
      const status =
        graded?.status ??
        (earned >= maxPoints * 0.85
          ? 'correct'
          : earned > 0
          ? 'partial'
          : 'incorrect');

      return {
        questionId: q.id,
        earnedPoints: earned,
        maxPoints,
        status,
        feedback:
          graded?.feedback ||
          'Compare your response against the reference answer below.',
        explanation: q.explanation,
        correctAnswerDisplay: q.expectedAnswer,
      };
    });

    const totalEarned = results.reduce((sum, r) => sum + r.earnedPoints, 0);
    const totalPossible = results.reduce((sum, r) => sum + r.maxPoints, 0);
    const percentage =
      totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;
    const passed = percentage >= 60;

    const overallFeedback =
      percentage >= 85
        ? `Strong mastery of ${input.stepTitle}. You are ready to advance to dependent topics.`
        : passed
        ? `Good grasp of ${input.stepTitle}. Review any partial or missed explanations before continuing.`
        : `You scored ${percentage}%. Review the explanations below and retry the quiz to lock in ${input.stepTitle}.`;

    return {
      totalEarned,
      totalPossible,
      percentage,
      passed,
      overallFeedback,
      results,
    };
  }
);
