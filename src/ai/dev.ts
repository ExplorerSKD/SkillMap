'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/generate-ai-mind-map.ts';
import '@/ai/flows/provide-brief-explanations.ts';
import '@/ai/flows/generate-learning-resources.ts';
