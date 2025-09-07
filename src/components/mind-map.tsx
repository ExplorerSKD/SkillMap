
'use client';

import { useState } from 'react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { provideBriefExplanation } from '@/ai/flows/provide-brief-explanations';
import {
  BrainCircuit,
  Info,
  CheckCircle,
  GraduationCap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { useToast } from '@/hooks/use-toast';
import type { LearningPath } from '@/ai/schemas/mind-map';

const ExplainableNode = ({
  topic,
  children,
}: {
  topic: string;
  children: React.ReactNode;
}) => {
  const [explanation, setExplanation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const handleFetchExplanation = async () => {
    if (explanation || isLoading) return;
    setIsLoading(true);
    try {
      const result = await provideBriefExplanation({ topic });
      if (result.explanation) {
        setExplanation(result.explanation);
      } else {
        throw new Error('No explanation was returned.');
      }
    } catch (error) {
      console.error(error);
      setExplanation('Could not load explanation at this time.');
      toast({
        variant: 'destructive',
        title: 'Explanation Error',
        description: 'Failed to fetch explanation for this topic.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          handleFetchExplanation();
        }
      }}
    >
      <PopoverTrigger asChild>
        <button className="absolute top-3 right-3 text-muted-foreground hover:text-primary transition-colors">
          <Info className="h-5 w-5" />
        </button>
      </PopoverTrigger>
      {children}
      <PopoverContent className="w-80 shadow-xl rounded-xl">
        <div className="space-y-2">
          <h4 className="font-medium leading-none font-headline">{topic}</h4>
          {isLoading ? (
            <div className="space-y-2 pt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{explanation}</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export const MindMap = ({ data }: { data: LearningPath }) => {
  return (
    <div className="p-4 sm:p-6 md:p-8 font-body">
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-3 mb-4">
          <BrainCircuit className="h-10 w-10 text-primary" />
          <h1 className="text-4xl font-bold font-headline text-center">
            Your SkillMap for &quot;{data.topic}&quot;
          </h1>
        </div>
        <p className="text-lg text-muted-foreground mb-12 max-w-2xl text-center">
          Follow this path to master the key concepts, from the ground up. Hover
          on <Info className="inline h-4 w-4" /> for quick explanations.
        </p>
      </div>

      <div className="relative flex flex-col items-center gap-12">
        {/* Vertical Connector */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-full w-0.5 bg-border -z-10"></div>

        {data.steps.map((step, index) => (
          <div
            key={index}
            className="relative w-full max-w-5xl flex items-center justify-center"
          >
            <div
              className={cn(
                'flex items-center w-full',
                index % 2 === 0 ? 'flex-row-reverse' : 'flex-row'
              )}
            >
              {/* Card */}
              <Card className="w-1/2 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-l-4 border-primary rounded-xl bg-card">
                <div className="relative">
                  <ExplainableNode topic={step.title}>
                    <CardHeader>
                      <CardTitle className="font-headline text-xl pr-6">
                        {step.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground mb-4">
                        {step.description}
                      </p>
                      <ul className="space-y-3">
                        {step.keyConcepts.map((concept, i) => (
                          <li key={i} className="flex items-start gap-3">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                            <span className='text-base'>{concept}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </ExplainableNode>
                </div>
              </Card>

              {/* Connector Node and line */}
              <div className="w-1/2 flex items-center justify-center relative">
                <div
                  className={cn(
                    'absolute h-0.5 bg-border w-full',
                    index % 2 === 0 ? 'right-1/2' : 'left-1/2'
                  )}
                ></div>
                <div className="relative bg-background p-1.5 rounded-full border-2 border-border shadow-md">
                  <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold font-headline text-lg">
                    {index + 1}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
        <div className="relative flex flex-col items-center justify-center gap-4 text-center">
            <div className="relative bg-background p-1.5 rounded-full border-2 border-green-500 shadow-md">
              <div className="h-12 w-12 rounded-full bg-green-500 text-white flex items-center justify-center">
                <GraduationCap className="h-7 w-7" />
              </div>
            </div>
            <h3 className="text-xl font-headline font-semibold text-muted-foreground">
              Continue with Learning Resources!
            </h3>
            <p className="text-muted-foreground max-w-sm">
                You've completed the roadmap. Now, dive into the curated resources to solidify your knowledge.
            </p>
        </div>
      </div>
    </div>
  );
};
