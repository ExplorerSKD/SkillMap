
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BrainCircuit, Sparkles } from 'lucide-react';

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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AppHeader } from '@/components/app-header';

const FormSchema = z.object({
  topic: z
    .string()
    .min(3, { message: 'Topic must be at least 3 characters long.' })
    .max(100, { message: 'Topic must be less than 100 characters long.' }),
});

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
    router.push(`/mindmap?topic=${encodeURIComponent(values.topic)}`);
  };

  return (
    <div className="flex flex-col min-h-screen">
       <div className="absolute top-0 left-0 w-full h-full bg-background -z-10 overflow-hidden">
         <div className="absolute inset-0 bg-[radial-gradient(circle_800px_at_50%_200px,#0d3a8855,transparent)]" />
       </div>
      <AppHeader />
      <main className="container mx-auto flex flex-grow items-center justify-center px-4">
        <div className="w-full max-w-xl">
          <div className="flex flex-col items-center text-center animate-fade-in-up">
            <div className="flex items-center gap-3">
              <BrainCircuit className="h-12 w-12 text-primary" />
              <h1 className="text-5xl md:text-6xl font-headline font-bold tracking-tight">
                SkillMap
              </h1>
            </div>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground [text-wrap:balance]">
              Generate beautiful, interactive mind maps to accelerate your learning on any topic.
            </p>
          </div>

          <Card className="mx-auto mt-10 shadow-xl border-t-4 border-t-primary rounded-2xl bg-card/80 backdrop-blur-sm animate-fade-in-up animation-delay-400">
            <CardHeader>
              <CardTitle className="font-headline text-2xl flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-primary" />
                Enter a Topic to Learn
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-6"
                >
                  <FormField
                    control={form.control}
                    name="topic"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="sr-only">Topic</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Machine Learning, The Roman Empire, Photosynthesis"
                            {...field}
                            disabled={isPending}
                            className="text-base py-6"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full font-bold text-base py-6"
                    disabled={isPending}
                  >
                    {isPending ? 'Generating...' : 'Generate SkillMap'}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
