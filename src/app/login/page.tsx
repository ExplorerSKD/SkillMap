'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AppHeader } from '@/components/app-header';
import { useAuth } from '@/context/auth-context';

const FormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z
    .string()
    .min(6, { message: 'Password must be at least 6 characters.' }),
});

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = FormSchema.safeParse({ email, password });
    if (!result.success) {
      toast({
        variant: 'destructive',
        title: 'Invalid details',
        description: result.error.errors[0].message,
      });
      return;
    }

    try {
      setLoading(true);
      const inferredName = email.split('@')[0] || 'Student';
      login(inferredName, email);
      toast({ title: 'Signed in', description: `Active session for ${email}` });
      router.push('/generate');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="container flex flex-grow items-center justify-center py-12">
        <Card className="w-full max-w-md border-border bg-card">
          <CardHeader className="space-y-1.5">
            <CardTitle className="text-2xl font-medium font-headline">
              Sign in to SkillMap
            </CardTitle>
            <CardDescription>
              Local session for saving your roadmap progress and quiz scores
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="student@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              New here?{' '}
              <Link href="/signup" className="text-foreground underline-offset-4 hover:underline">
                Create a local account
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
