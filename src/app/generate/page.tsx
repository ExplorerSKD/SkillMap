'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, FileUp, Network } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AppHeader } from '@/components/app-header';

const FormSchema = z.object({
  topic: z
    .string()
    .min(2, { message: 'Topic must be at least 2 characters long.' })
    .max(120, { message: 'Topic must be under 120 characters.' }),
});

const starterTopics = [
  'Data Structures & Algorithms',
  'Neural Networks',
  'Computer Networks',
  'Database Normalization',
  'Quantum Computing',
  'Macroeconomics',
];

export default function GeneratePage() {
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      topic: '',
    },
  });

  const onSubmit = (values: z.infer<typeof FormSchema>) => {
    setIsPending(true);
    router.push(`/mindmap?topic=${encodeURIComponent(values.topic.trim())}`);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="container flex flex-grow items-center justify-center py-12">
        <div className="w-full max-w-2xl space-y-6 animate-enter">
          <div className="space-y-2">
            <p className="font-mono text-xs text-muted-foreground">
              Knowledge Graph Generator
            </p>
            <h1 className="font-headline text-3xl font-medium tracking-tight sm:text-4xl">
              What do you want to master next?
            </h1>
            <p className="text-sm leading-6 text-muted-foreground">
              Enter any subject to build an interactive 2D/3D knowledge graph
              with prerequisite links, concept explanations, curated resources,
              and step-by-step AI quizzes.
            </p>
          </div>

          <Card className="border-border bg-card">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-medium font-headline">
                <Network className="h-4 w-4 text-primary" strokeWidth={1.5} />
                Generate from topic
              </CardTitle>
              <CardDescription>
                Or switch to{' '}
                <Link
                  href="/documents"
                  className="text-foreground underline underline-offset-4"
                >
                  Document Studio
                </Link>{' '}
                to upload PDFs, PowerPoint slides, or notes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="topic"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="sr-only">Topic</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Operating Systems, Graph Theory, Cell Biology"
                            {...field}
                            disabled={isPending}
                            className="h-12 bg-background text-base"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                      type="submit"
                      size="lg"
                      className="h-11 flex-1 font-medium"
                      disabled={isPending}
                    >
                      {isPending ? 'Generating graph...' : 'Build Knowledge Graph'}
                      <ArrowRight className="ml-2 h-4 w-4" strokeWidth={1.5} />
                    </Button>
                    <Button
                      asChild
                      type="button"
                      variant="outline"
                      size="lg"
                      className="h-11 bg-secondary/40 font-medium"
                    >
                      <Link href="/documents">
                        <FileUp className="mr-2 h-4 w-4" strokeWidth={1.5} />
                        Upload PDF / PPTX
                      </Link>
                    </Button>
                  </div>
                </form>
              </Form>

              <div className="border-t border-border pt-4">
                <p className="mb-2.5 text-xs text-muted-foreground">
                  Quick examples
                </p>
                <div className="flex flex-wrap gap-2">
                  {starterTopics.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        form.setValue('topic', topic);
                        setIsPending(true);
                        router.push(
                          `/mindmap?topic=${encodeURIComponent(topic)}`
                        );
                      }}
                      className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground disabled:opacity-50"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
