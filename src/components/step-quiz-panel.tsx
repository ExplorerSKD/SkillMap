'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  evaluateQuizAnswers,
  generateStepQuiz,
} from '@/ai/flows/quiz-flows';
import type {
  EvaluateQuizOutput,
  QuizDifficulty,
  QuizQuestion,
} from '@/ai/schemas/quiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type StepQuizPanelProps = {
  topic: string;
  stepTitle: string;
  stepDescription?: string;
  keyConcepts: string[];
  defaultDifficulty?: QuizDifficulty;
  sourceContent?: string;
  questionCount?: number;
  onEvaluated?: (
    result: EvaluateQuizOutput,
    difficulty: QuizDifficulty
  ) => void;
};

const difficulties: Array<{ value: QuizDifficulty; label: string }> = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export function StepQuizPanel({
  topic,
  stepTitle,
  stepDescription,
  keyConcepts,
  defaultDifficulty = 'intermediate',
  sourceContent,
  questionCount = 5,
  onEvaluated,
}: StepQuizPanelProps) {
  const { toast } = useToast();
  const [difficulty, setDifficulty] =
    useState<QuizDifficulty>(defaultDifficulty);
  const [quizTitle, setQuizTitle] = useState<string>('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [mcqSelections, setMcqSelections] = useState<Record<string, number>>(
    {}
  );
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluateQuizOutput | null>(null);

  const handleGenerate = async (targetDiff: QuizDifficulty = difficulty) => {
    setIsGenerating(true);
    setEvaluation(null);
    setMcqSelections({});
    setTextAnswers({});
    try {
      const res = await generateStepQuiz({
        topic,
        stepTitle,
        stepDescription,
        keyConcepts: keyConcepts.length > 0 ? keyConcepts : [stepTitle],
        difficulty: targetDiff,
        questionCount,
        sourceContent,
      });
      setQuizTitle(res.quizTitle);
      setQuestions(res.questions);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Quiz generation failed',
        description:
          err instanceof Error ? err.message : 'Unable to create quiz.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEvaluate = async () => {
    if (questions.length === 0) return;
    setIsGrading(true);
    try {
      const answers = questions.map((q) => ({
        questionId: q.id,
        selectedOptionIndex: mcqSelections[q.id],
        textAnswer: textAnswers[q.id] ?? '',
      }));

      const res = await evaluateQuizAnswers({
        topic,
        stepTitle,
        questions,
        answers,
      });
      setEvaluation(res);
      onEvaluated?.(res, difficulty);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Evaluation failed',
        description:
          err instanceof Error ? err.message : 'Unable to grade quiz answers.',
      });
    } finally {
      setIsGrading(false);
    }
  };

  const answeredCount = questions.filter((q) => {
    if (q.type === 'mcq') return typeof mcqSelections[q.id] === 'number';
    return (textAnswers[q.id] ?? '').trim().length > 0;
  }).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-muted-foreground">
            Difficulty calibration
          </p>
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            {difficulties.map((d) => (
              <button
                key={d.value}
                type="button"
                disabled={isGenerating || isGrading}
                onClick={() => setDifficulty(d.value)}
                className={cn(
                  'rounded px-3 py-1 text-xs font-medium transition-colors',
                  difficulty === d.value
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <Button
          type="button"
          onClick={() => handleGenerate(difficulty)}
          disabled={isGenerating || isGrading}
          variant={questions.length > 0 ? 'outline' : 'default'}
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.5} />
              Generating questions...
            </>
          ) : questions.length > 0 ? (
            <>
              <RotateCcw className="mr-2 h-4 w-4" strokeWidth={1.5} />
              New {difficulty} quiz
            </>
          ) : (
            <>
              <ClipboardCheck className="mr-2 h-4 w-4" strokeWidth={1.5} />
              Generate Quiz ({questionCount} Qs)
            </>
          )}
        </Button>
      </div>

      {isGenerating && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-border bg-background p-4 space-y-3"
            >
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-4/5" />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isGenerating && questions.length === 0 && (
        <div className="rounded-lg border border-dashed border-border bg-background/60 p-8 text-center">
          <p className="text-sm font-medium text-foreground">
            Test your grasp of {stepTitle}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Includes multiple-choice and short-answer questions with automatic AI evaluation and explanations.
          </p>
        </div>
      )}

      {!isGenerating && questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-headline text-base font-medium text-foreground">
              {quizTitle || `${stepTitle} Quiz`}
            </h3>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {answeredCount}/{questions.length} answered
            </span>
          </div>

          {evaluation && (
            <div
              className={cn(
                'rounded-lg border p-4 space-y-2',
                evaluation.passed
                  ? 'border-[#3EB884]/40 bg-[#3EB884]/10'
                  : 'border-[#E29D48]/40 bg-[#E29D48]/10'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {evaluation.passed ? (
                    <CheckCircle2
                      className="h-4 w-4 text-[#3EB884]"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <AlertCircle
                      className="h-4 w-4 text-[#E29D48]"
                      strokeWidth={1.5}
                    />
                  )}
                  <span className="font-medium text-sm text-foreground">
                    {evaluation.passed ? 'Step Passed' : 'Needs Review'}
                  </span>
                </div>
                <span className="font-mono text-sm font-medium text-foreground tabular-nums">
                  {evaluation.totalEarned} / {evaluation.totalPossible} pts (
                  {evaluation.percentage}%)
                </span>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                {evaluation.overallFeedback}
              </p>
            </div>
          )}

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const result = evaluation?.results.find(
                (r) => r.questionId === q.id
              );

              return (
                <div
                  key={q.id}
                  className="rounded-lg border border-border bg-background p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-primary tabular-nums">
                        Q{String(idx + 1).padStart(2, '0')}
                      </span>
                      <Badge variant="outline" className="text-[11px]">
                        {q.type === 'mcq' ? 'Multiple choice' : 'Short answer'}
                      </Badge>
                      <Badge variant="secondary" className="text-[11px] capitalize">
                        {q.difficulty}
                      </Badge>
                    </div>
                    {result ? (
                      <span
                        className={cn(
                          'font-mono text-xs tabular-nums',
                          result.status === 'correct'
                            ? 'text-[#3EB884]'
                            : result.status === 'partial'
                            ? 'text-[#E29D48]'
                            : 'text-destructive'
                        )}
                      >
                        {result.earnedPoints}/{result.maxPoints} pts ·{' '}
                        {result.status}
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {q.points} pts
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-medium leading-6 text-foreground">
                    {q.prompt}
                  </p>

                  {q.type === 'mcq' ? (
                    <div className="grid grid-cols-1 gap-2">
                      {(q.options ?? []).map((opt, optIdx) => {
                        const isSelected = mcqSelections[q.id] === optIdx;
                        const isCorrectOpt =
                          evaluation && q.correctOptionIndex === optIdx;
                        const isWrongSelected =
                          evaluation &&
                          isSelected &&
                          q.correctOptionIndex !== optIdx;

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={Boolean(evaluation) || isGrading}
                            onClick={() =>
                              setMcqSelections((prev) => ({
                                ...prev,
                                [q.id]: optIdx,
                              }))
                            }
                            className={cn(
                              'flex items-start gap-3 rounded-md border px-3 py-2.5 text-left text-xs leading-5 transition-colors',
                              isCorrectOpt
                                ? 'border-[#3EB884] bg-[#3EB884]/10 text-foreground'
                                : isWrongSelected
                                ? 'border-destructive bg-destructive/10 text-foreground'
                                : isSelected
                                ? 'border-primary bg-secondary text-foreground'
                                : 'border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground'
                            )}
                          >
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span className="flex-1">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <Textarea
                      value={textAnswers[q.id] ?? ''}
                      onChange={(e) =>
                        setTextAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      disabled={Boolean(evaluation) || isGrading}
                      placeholder="Write a concise explanation in your own words..."
                      rows={3}
                      className="bg-card text-sm"
                    />
                  )}

                  {result && (
                    <div className="rounded-md border border-border bg-card p-3 space-y-1.5 text-xs">
                      <p className="font-medium text-foreground">
                        Feedback:{' '}
                        <span className="font-normal text-muted-foreground">
                          {result.feedback}
                        </span>
                      </p>
                      {q.type === 'short_answer' && (
                        <p className="font-medium text-foreground">
                          Reference answer:{' '}
                          <span className="font-normal text-muted-foreground">
                            {result.correctAnswerDisplay}
                          </span>
                        </p>
                      )}
                      <p className="font-medium text-foreground">
                        Explanation:{' '}
                        <span className="font-normal text-muted-foreground">
                          {result.explanation}
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!evaluation && (
            <div className="flex justify-end pt-2">
              <Button
                type="button"
                onClick={handleEvaluate}
                disabled={isGrading || answeredCount === 0}
                size="lg"
              >
                {isGrading ? (
                  <>
                    <Loader2
                      className="mr-2 h-4 w-4 animate-spin"
                      strokeWidth={1.5}
                    />
                    Evaluating answers...
                  </>
                ) : (
                  'Submit & Auto-Grade'
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
