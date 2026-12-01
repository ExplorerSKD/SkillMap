'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Info,
  ArrowRight,
} from 'lucide-react';
import { provideBriefExplanation } from '@/ai/flows/provide-brief-explanations';
import type { LearningPath } from '@/ai/schemas/mind-map';
import type { StepProgressEntry } from '@/lib/study-storage';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ExplainableConcept = ({
  parentTopic,
  concept,
}: {
  parentTopic: string;
  concept: string;
}) => {
  const [explanation, setExplanation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleFetch = async () => {
    if (explanation || isLoading) return;
    setIsLoading(true);
    try {
      const result = await provideBriefExplanation({
        topic: `${parentTopic} — ${concept}`,
      });
      setExplanation(result.explanation || 'No explanation returned.');
    } catch {
      setExplanation('Could not load explanation right now.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) void handleFetch();
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary/50"
        >
          <span>{concept}</span>
          <Info className="h-3 w-3 text-muted-foreground" strokeWidth={1.5} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 border-border bg-popover p-3.5 shadow-lg">
        <div className="space-y-1.5">
          <h4 className="font-headline text-xs font-medium text-foreground">
            {concept}
          </h4>
          {isLoading ? (
            <div className="space-y-1.5 pt-1">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
            </div>
          ) : (
            <p className="text-xs leading-5 text-muted-foreground">
              {explanation}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export const MindMap = ({
  data,
  progress,
  onCompleteAndQuiz,
  onToggleStepComplete,
}: {
  data: LearningPath;
  progress: Record<string, StepProgressEntry>;
  onCompleteAndQuiz: (stepIndex: number) => void;
  onToggleStepComplete: (stepId: string, stepIndex: number) => void;
}) => {
  const titleById = new Map(
    data.steps.map((s, idx) => [s.stepId || `step-${idx + 1}`, s.title])
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-headline text-xl font-medium text-foreground">
            Learning Path & Step Assessments
          </h2>
          <p className="text-sm text-muted-foreground">
            Click any concept chip for a brief AI explanation, or finish a step to launch its quiz.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.steps.map((step, index) => {
          const stepId = step.stepId || `step-${index + 1}`;
          const stepProg = progress[stepId];
          const isCompleted = Boolean(stepProg?.completed);
          const prereqNames = (step.prerequisiteStepIds ?? [])
            .map((pid) => titleById.get(pid))
            .filter((name): name is string => Boolean(name));

          return (
            <div
              key={stepId}
              className={cn(
                'flex flex-col justify-between rounded-xl border bg-card p-5 space-y-4 transition-colors',
                isCompleted ? 'border-[#3EB884]/45' : 'border-border'
              )}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleStepComplete(stepId, index)}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                      title={
                        isCompleted
                          ? 'Step completed'
                          : 'Mark step complete & open quiz'
                      }
                    >
                      {isCompleted ? (
                        <CheckCircle2
                          className="h-5 w-5 text-[#3EB884]"
                          strokeWidth={1.5}
                        />
                      ) : (
                        <Circle className="h-5 w-5" strokeWidth={1.5} />
                      )}
                    </button>
                    <span className="font-mono text-xs text-primary tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <Badge variant="outline" className="text-[11px] capitalize">
                      {step.level || 'intermediate'}
                    </Badge>
                  </div>

                  {typeof stepProg?.lastScore === 'number' && (
                    <Badge
                      variant="secondary"
                      className="font-mono text-[11px] tabular-nums"
                    >
                      Quiz: {stepProg.lastScore}%
                    </Badge>
                  )}
                </div>

                <div>
                  <h3 className="font-headline text-lg font-medium text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                    {step.description}
                  </p>
                </div>

                {prereqNames.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <span>Prerequisites:</span>
                    {prereqNames.map((pname) => (
                      <span
                        key={pname}
                        className="inline-flex items-center gap-1 rounded bg-background px-2 py-0.5 text-[11px] text-foreground border border-border"
                      >
                        <ArrowRight className="h-3 w-3 text-primary" strokeWidth={1.5} />
                        {pname}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {step.keyConcepts.map((concept, i) => (
                    <ExplainableConcept
                      key={i}
                      parentTopic={data.topic}
                      concept={concept}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-xs text-muted-foreground">
                  {isCompleted
                    ? 'Completed'
                    : 'Finish step to unlock assessment'}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant={isCompleted ? 'outline' : 'default'}
                  onClick={() => onCompleteAndQuiz(index)}
                  className="h-8 gap-1.5 text-xs"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {typeof stepProg?.lastScore === 'number'
                    ? 'Retake Quiz'
                    : 'Complete & Take Quiz'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
