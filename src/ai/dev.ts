'use server';
import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import '@/ai/flows/generate-ai-mind-map.ts';
import '@/ai/flows/provide-brief-explanations.ts';
import '@/ai/flows/generate-learning-resources.ts';
import '@/ai/flows/quiz-flows.ts';
import '@/ai/flows/document-flows.ts';
