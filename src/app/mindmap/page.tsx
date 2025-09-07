
'use client';

import { Suspense, useEffect, useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  BrainCircuit,
  BookOpen,
  ExternalLink,
  Book,
  FileText,
  Video,
  Code,
  GraduationCap,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { generateAiMindMap } from '@/ai/flows/generate-ai-mind-map';
import { generateLearningResources } from '@/ai/flows/generate-learning-resources';
import { type LearningResource } from '@/ai/schemas/learning-resources';
import { MindMap } from '@/components/mind-map';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import type { LearningPath } from '@/ai/schemas/mind-map';
import { AppHeader } from '@/components/app-header';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from '@/components/ui/sheet';

const resourceIcons: Record<LearningResource['type'], React.ReactNode> = {
  article: <FileText className="w-4 h-4 mr-2" />,
  video: <Video className="w-4 h-4 mr-2" />,
  book: <Book className="w-4 h-4 mr-2" />,
  documentation: <Code className="w-4 h-4 mr-2" />,
  course: <GraduationCap className="w-4 h-4 mr-2" />,
};

function MindMapPage() {
  const searchParams = useSearchParams();
  const topic = searchParams.get('topic') || '';

  const [mindMapData, setMindMapData] = useState<LearningPath | null>(null);
  const [learningResources, setLearningResources] = useState<
    LearningResource[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  useEffect(() => {
    if (topic) {
      startTransition(async () => {
        setError(null);
        try {
          const [mindMapResult, resourcesResult] = await Promise.all([
            generateAiMindMap({ topic }),
            generateLearningResources({ topic }),
          ]);

          if (mindMapResult) {
            setMindMapData(mindMapResult);
          } else {
            throw new Error('Received an empty mind map from the AI.');
          }

          if (resourcesResult && resourcesResult.resources) {
            setLearningResources(resourcesResult.resources);
          } else {
            // Non-critical, so we can continue without resources
            console.warn('Could not fetch learning resources.');
          }
        } catch (e: unknown) {
          const errorMessage = e instanceof Error ? e.message : String(e);
          setError(errorMessage);
          toast({
            variant: 'destructive',
            title: 'Error Generating SkillMap',
            description: errorMessage,
          });
        }
      });
    }
  }, [topic, toast]);

  return (
    <div className="flex h-screen flex-col">
      <AppHeader />
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto bg-muted/30 p-4 sm:p-6 md:p-8 relative">
          <Sheet>
            {mindMapData && !isPending && (
              <SheetTrigger asChild>
                <Button className="absolute top-6 right-6 z-10 shadow-lg">
                  <BookOpen className="mr-2 h-5 w-5" />
                  Resources
                </Button>
              </SheetTrigger>
            )}
            <SheetContent className="w-[450px] sm:max-w-xl flex flex-col">
              <SheetHeader>
                <SheetTitle className="font-headline text-2xl">
                  Learning Resources
                </SheetTitle>
                <SheetDescription>
                  Curated materials for &quot;{topic}&quot; to deepen your understanding.
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 py-6 flex-grow overflow-y-auto pr-6 -mr-6 custom-scrollbar">
                {(isPending || (mindMapData && learningResources.length === 0 && !isPending)) &&
                  Array.from({ length: 4 }).map((_, i) => (
                    <Card key={i} className="p-4">
                      <div className="space-y-3">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                        <div className="flex items-center gap-2 pt-1">
                          <Skeleton className="h-6 w-20 rounded-full" />
                          <Skeleton className="h-6 w-24 rounded-full" />
                        </div>
                      </div>
                    </Card>
                  ))}
                {!isPending && learningResources.length === 0 && !mindMapData && (
                    <div className='flex flex-col items-center justify-center h-full text-center'>
                        <p className='text-muted-foreground'>No resources found for this topic.</p>
                    </div>
                )}
                {learningResources.map((resource, index) => (
                  <Card
                    key={index}
                    className="transition-all duration-300 hover:shadow-lg hover:border-primary/50"
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start gap-4">
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-grow group"
                        >
                          <h3 className="font-semibold group-hover:underline group-hover:text-primary">
                            {resource.title}
                          </h3>
                        </a>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-primary shrink-0"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 mb-3">
                        {resource.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="secondary" className="capitalize">
                          {resourceIcons[resource.type]}
                          {resource.type}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {resource.level}
                        </Badge>
                        {resource.duration && (
                          <Badge variant="outline">{resource.duration}</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </SheetContent>
          </Sheet>
          {isPending && (
            <div className="flex h-full items-center justify-center">
              <div className="space-y-4 text-center">
                <div className="flex justify-center items-center">
                  <BrainCircuit className="h-12 w-12 text-primary animate-pulse" />
                </div>
                <p className="text-lg text-muted-foreground mt-4">
                  Generating your SkillMap for &quot;{topic}&quot;...
                </p>
                <p className='text-sm text-muted-foreground/80'>This may take a moment.</p>
              </div>
            </div>
          )}
          {error && !isPending && (
            <div className="flex h-full items-center justify-center text-center">
              <Card className="p-8 max-w-md mx-auto bg-destructive/10 border-destructive">
                <h3 className="font-headline text-destructive text-xl mb-2">Oops! Something went wrong.</h3>
                <p className="text-destructive/80 mb-4 text-sm">{error}</p>

                <Button
                  onClick={() => window.location.reload()}
                  variant="destructive"
                >
                  Try Again
                </Button>
              </Card>
            </div>
          )}
          {mindMapData && !isPending && <MindMap data={mindMapData} />}
        </main>
      </div>
    </div>
  );
}

export default function MindMapPageWrapper() {
  return (
    <Suspense fallback={
        <div className="w-full h-screen flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <BrainCircuit className="h-12 w-12 text-primary animate-pulse" />
                <p className="text-muted-foreground">Loading SkillMap...</p>
            </div>
        </div>
    }>
      <MindMapPage />
    </Suspense>
  );
}
