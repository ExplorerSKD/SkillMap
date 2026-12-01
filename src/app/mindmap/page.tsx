'use client';

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Book,
  BookOpen,
  Code,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  RotateCcw,
  Video,
} from 'lucide-react';
import { generateAiMindMap } from '@/ai/flows/generate-ai-mind-map';
import { generateLearningResources } from '@/ai/flows/generate-learning-resources';
import type { LearningResource } from '@/ai/schemas/learning-resources';
import type { LearningPath } from '@/ai/schemas/mind-map';
import type { EvaluateQuizOutput, QuizDifficulty } from '@/ai/schemas/quiz';
import { AppHeader } from '@/components/app-header';
import { KnowledgeGraph } from '@/components/knowledge-graph';
import { MindMap } from '@/components/mind-map';
import { StepQuizPanel } from '@/components/step-quiz-panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  cacheDocumentRoadmap,
  getCachedDocumentRoadmap,
  getStoredDocumentById,
  loadTopicProgress,
  saveStepProgress,
  type StepProgressEntry,
  type StoredDocument,
} from '@/lib/study-storage';

const resourceIcons: Record<LearningResource['type'], React.ReactNode> = {
  article: <FileText className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />,
  video: <Video className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />,
  book: <Book className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />,
  documentation: <Code className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />,
  course: <GraduationCap className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />,
};

function MindMapPage() {
  const searchParams = useSearchParams();
  const topicParam = searchParams.get('topic') || '';
  const docIdParam = searchParams.get('docId') || '';

  const [sourceDoc, setSourceDoc] = useState<StoredDocument | null>(null);
  const [mindMapData, setMindMapData] = useState<LearningPath | null>(null);
  const [learningResources, setLearningResources] = useState<
    LearningResource[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [progress, setProgress] = useState<Record<string, StepProgressEntry>>(
    {}
  );
  const [quizStepIndex, setQuizStepIndex] = useState<number | null>(null);

  const { toast } = useToast();

  const mapKey = docIdParam
    ? `doc:${docIdParam}`
    : topicParam
    ? `topic:${topicParam.toLowerCase()}`
    : '';

  const loadWorkspace = useCallback(
    (forceRegenerate = false) => {
      if (!topicParam && !docIdParam) return;

      startTransition(async () => {
        setError(null);
        try {
          let activeDoc: StoredDocument | null = null;
          let targetTopic = topicParam;

          if (docIdParam) {
            activeDoc = getStoredDocumentById(docIdParam);
            if (!activeDoc) {
              throw new Error(
                'Uploaded document was not found in local storage. Re-upload it from Document Studio.'
              );
            }
            setSourceDoc(activeDoc);
            targetTopic = activeDoc.analysis.title || activeDoc.fileName;

            if (!forceRegenerate) {
              const cached = getCachedDocumentRoadmap(docIdParam);
              if (cached) {
                setMindMapData(cached);
                const resList = await generateLearningResources({
                  topic: targetTopic,
                });
                if (resList?.resources) {
                  setLearningResources(resList.resources);
                }
                return;
              }
            }
          } else {
            setSourceDoc(null);
          }

          const [mindMapResult, resourcesResult] = await Promise.all([
            generateAiMindMap(
              activeDoc
                ? {
                    topic: targetTopic,
                    documentContext: {
                      title: activeDoc.analysis.title || activeDoc.fileName,
                      content: activeDoc.content,
                    },
                  }
                : { topic: targetTopic }
            ),
            generateLearningResources({ topic: targetTopic }),
          ]);

          if (mindMapResult) {
            setMindMapData(mindMapResult);
            if (activeDoc) {
              cacheDocumentRoadmap(activeDoc.id, mindMapResult);
            }
          } else {
            throw new Error('Received an empty knowledge graph from the AI.');
          }

          if (resourcesResult?.resources) {
            setLearningResources(resourcesResult.resources);
          }
        } catch (e: unknown) {
          const errorMessage = e instanceof Error ? e.message : String(e);
          setError(errorMessage);
          toast({
            variant: 'destructive',
            title: 'Could not build Knowledge Graph',
            description: errorMessage,
          });
        }
      });
    },
    [topicParam, docIdParam, toast]
  );

  useEffect(() => {
    if (mapKey) {
      setProgress(loadTopicProgress(mapKey));
    }
    loadWorkspace(false);
  }, [mapKey, loadWorkspace]);

  const completedStepIds = useMemo(() => {
    const set = new Set<string>();
    Object.entries(progress).forEach(([stepId, entry]) => {
      if (entry.completed) set.add(stepId);
    });
    return set;
  }, [progress]);

  const totalSteps = mindMapData?.steps.length ?? 0;
  const completedCount = mindMapData
    ? mindMapData.steps.filter((s, idx) =>
        completedStepIds.has(s.stepId || `step-${idx + 1}`)
      ).length
    : 0;
  const progressPercent =
    totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  const activeQuizStep =
    quizStepIndex !== null && mindMapData
      ? mindMapData.steps[quizStepIndex] ?? null
      : null;

  const handleToggleStepComplete = (stepId: string, stepIndex: number) => {
    const existing = progress[stepId];
    const nextCompleted = !existing?.completed;
    const updated = saveStepProgress(mapKey, stepId, {
      ...existing,
      completed: nextCompleted,
    });
    setProgress(updated);
    if (nextCompleted) {
      setQuizStepIndex(stepIndex);
    }
  };

  const handleQuizEvaluated = (
    stepId: string,
    result: EvaluateQuizOutput,
    difficulty: QuizDifficulty
  ) => {
    const existing = progress[stepId];
    const updated = saveStepProgress(mapKey, stepId, {
      completed: result.passed || Boolean(existing?.completed),
      lastScore: result.percentage,
      lastDifficulty: difficulty,
    });
    setProgress(updated);
  };

  if (!topicParam && !docIdParam) {
    return (
      <div className="flex min-h-screen flex-col">
        <AppHeader />
        <main className="container flex flex-grow items-center justify-center py-12">
          <Card className="max-w-md border-border bg-card p-6 text-center space-y-4">
            <h1 className="font-headline text-xl font-medium">
              No topic or document selected
            </h1>
            <p className="text-sm text-muted-foreground">
              Enter a topic or upload a study file to generate a 3D knowledge graph.
            </p>
            <div className="flex justify-center gap-3">
              <Button asChild>
                <Link href="/generate">Enter a topic</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/documents">Upload PDF / PPTX</Link>
              </Button>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="container flex-grow py-6 space-y-8">
        {isPending && (
          <div className="flex min-h-[60vh] flex-col items-center justify-center text-center space-y-4">
            <Loader2
              className="h-8 w-8 animate-spin text-primary"
              strokeWidth={1.5}
            />
            <div className="space-y-1">
              <p className="font-headline text-lg font-medium text-foreground">
                Building Knowledge Graph for{' '}
                {sourceDoc ? sourceDoc.analysis.title : topicParam}
              </p>
              <p className="text-sm text-muted-foreground">
                Mapping prerequisite relationships, connected concepts, and curated study resources.
              </p>
            </div>
          </div>
        )}

        {error && !isPending && (
          <div className="flex min-h-[55vh] items-center justify-center">
            <Card className="max-w-lg border-destructive/40 bg-destructive/10 p-6 space-y-4">
              <div className="space-y-1.5">
                <h2 className="font-headline text-lg font-medium text-destructive">
                  Failed to generate Knowledge Graph
                </h2>
                <p className="text-xs leading-5 text-muted-foreground break-words">
                  {error}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => loadWorkspace(true)}
                >
                  Try again
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/generate">Back to generator</Link>
                </Button>
              </div>
            </Card>
          </div>
        )}

        {mindMapData && !isPending && (
          <>
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 lg:flex-row lg:items-end">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    Knowledge Graph
                  </span>
                  {sourceDoc && (
                    <Badge variant="secondary" className="text-[11px]">
                      From {sourceDoc.fileType}: {sourceDoc.fileName}
                    </Badge>
                  )}
                </div>
                <h1 className="font-headline text-2xl font-medium tracking-tight sm:text-3xl">
                  {mindMapData.topic}
                </h1>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <div className="flex items-center gap-3 w-56">
                    <Progress value={progressPercent} className="h-2" />
                    <span className="font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {completedCount}/{totalSteps} steps ({progressPercent}%)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {sourceDoc && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => loadWorkspace(true)}
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                    Regenerate
                  </Button>
                )}
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm">
                      <BookOpen className="mr-2 h-4 w-4" strokeWidth={1.5} />
                      Learning Resources ({learningResources.length})
                    </Button>
                  </SheetTrigger>
                  <SheetContent className="flex w-[420px] flex-col sm:max-w-lg">
                    <SheetHeader>
                      <SheetTitle className="font-headline text-xl font-medium">
                        Curated Resources
                      </SheetTitle>
                      <SheetDescription>
                        External guides and courses for {mindMapData.topic}
                      </SheetDescription>
                    </SheetHeader>
                    <div className="mt-5 flex-grow space-y-3 overflow-y-auto pr-2 custom-scrollbar">
                      {learningResources.length === 0 ? (
                        <div className="space-y-3">
                          {Array.from({ length: 3 }).map((_, i) => (
                            <Card key={i} className="p-4">
                              <Skeleton className="mb-2 h-4 w-3/4" />
                              <Skeleton className="h-3 w-full" />
                            </Card>
                          ))}
                        </div>
                      ) : (
                        learningResources.map((resource, index) => (
                          <Card
                            key={index}
                            className="border-border bg-background transition-colors hover:border-primary/40"
                          >
                            <CardContent className="p-4 space-y-2.5">
                              <div className="flex items-start justify-between gap-3">
                                <a
                                  href={resource.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                                >
                                  {resource.title}
                                </a>
                                <a
                                  href={resource.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="shrink-0 text-muted-foreground hover:text-primary"
                                  aria-label={`Open ${resource.title}`}
                                >
                                  <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                                </a>
                              </div>
                              <p className="text-xs leading-5 text-muted-foreground">
                                {resource.description}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="secondary" className="text-[11px] capitalize">
                                  {resourceIcons[resource.type]}
                                  {resource.type}
                                </Badge>
                                <Badge variant="outline" className="text-[11px] capitalize">
                                  {resource.level}
                                </Badge>
                                {resource.duration && (
                                  <Badge variant="outline" className="font-mono text-[11px]">
                                    {resource.duration}
                                  </Badge>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </SheetContent>
                </Sheet>

                <Button asChild size="sm">
                  <Link href="/generate">New Topic</Link>
                </Button>
              </div>
            </div>

            <KnowledgeGraph
              data={mindMapData}
              completedStepIds={completedStepIds}
              onSelectStepQuiz={(idx) => setQuizStepIndex(idx)}
            />

            <MindMap
              data={mindMapData}
              progress={progress}
              onCompleteAndQuiz={(idx) => setQuizStepIndex(idx)}
              onToggleStepComplete={handleToggleStepComplete}
            />
          </>
        )}
      </main>

      <Dialog
        open={quizStepIndex !== null && Boolean(activeQuizStep)}
        onOpenChange={(open) => {
          if (!open) setQuizStepIndex(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto border-border bg-card custom-scrollbar">
          {activeQuizStep && mindMapData && quizStepIndex !== null && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="font-mono text-[11px]">
                    Step {String(quizStepIndex + 1).padStart(2, '0')} Assessment
                  </Badge>
                  <Badge variant="outline" className="text-[11px] capitalize">
                    {activeQuizStep.level || 'intermediate'}
                  </Badge>
                </div>
                <DialogTitle className="font-headline text-xl font-medium">
                  {activeQuizStep.title}
                </DialogTitle>
                <DialogDescription>
                  Complete this mixed MCQ and short-answer quiz to verify mastery of this roadmap step.
                </DialogDescription>
              </DialogHeader>

              <StepQuizPanel
                key={`${mapKey}-${activeQuizStep.stepId || quizStepIndex}`}
                topic={mindMapData.topic}
                stepTitle={activeQuizStep.title}
                stepDescription={activeQuizStep.description}
                keyConcepts={activeQuizStep.keyConcepts}
                defaultDifficulty={activeQuizStep.level || 'intermediate'}
                sourceContent={sourceDoc?.content}
                questionCount={5}
                onEvaluated={(res, diff) =>
                  handleQuizEvaluated(
                    activeQuizStep.stepId || `step-${quizStepIndex + 1}`,
                    res,
                    diff
                  )
                }
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function MindMapPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2
              className="h-6 w-6 animate-spin text-primary"
              strokeWidth={1.5}
            />
            <p className="text-sm text-muted-foreground">
              Loading Knowledge Graph...
            </p>
          </div>
        </div>
      }
    >
      <MindMapPage />
    </Suspense>
  );
}
