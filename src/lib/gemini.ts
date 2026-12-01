'use server';

import { generateTextWithFallback } from '@/ai/provider-router';

export async function askGemini(prompt: string): Promise<string> {
  const { text } = await generateTextWithFallback({ prompt });
  return text;
}
