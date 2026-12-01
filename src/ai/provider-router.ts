import { z } from 'zod';
import { ai, GEMINI_MODEL } from '@/ai/genkit';

const NVIDIA_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';
const NVIDIA_MODEL = 'nvidia/nemotron-3.5-super-vl-120b-a12b';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];

export type ProviderName = 'gemini' | 'nvidia' | 'groq';

const COOLDOWN_MS = 120_000; // 2 minutes cooldown when a provider is unavailable
const cooldownUntil: Record<ProviderName, number> = {
  gemini: 0,
  nvidia: 0,
  groq: 0,
};

function isInCooldown(provider: ProviderName): boolean {
  return Date.now() < cooldownUntil[provider];
}

function markCooldown(provider: ProviderName): void {
  cooldownUntil[provider] = Date.now() + COOLDOWN_MS;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);
}

type OpenAICompatibleOptions = {
  endpoint: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
  extraBody?: Record<string, unknown>;
  timeoutMs?: number;
};

function stripThinkingAndFences(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function extractFirstJsonObject(raw: string): string {
  const cleaned = stripThinkingAndFences(raw);
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

async function callOpenAICompatible({
  endpoint,
  apiKey,
  model,
  systemPrompt,
  userPrompt,
  jsonMode = false,
  extraBody = {},
  timeoutMs = 24000,
}: OpenAICompatibleOptions): Promise<string> {
  const payload: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.3,
    max_tokens: 2600,
    ...extraBody,
  };

  if (jsonMode) {
    payload.response_format = { type: 'json_object' };
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(`${model} HTTP ${response.status}: ${errText.slice(0, 300)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content || !content.trim()) {
    throw new Error(`${model} returned an empty response.`);
  }
  return stripThinkingAndFences(content);
}

/**
 * Generates plain text trying Gemini -> NVIDIA Nemotron -> Groq in order.
 */
export async function generateTextWithFallback(params: {
  prompt: string;
  systemPrompt?: string;
}): Promise<{ text: string; provider: ProviderName }> {
  const errors: string[] = [];
  const systemPrompt =
    params.systemPrompt || 'You are a concise, accurate academic assistant.';

  // 1. Primary: Google Gemini
  if (process.env.GEMINI_API_KEY && !isInCooldown('gemini')) {
    try {
      const response = await withTimeout(
        ai.generate({
          model: GEMINI_MODEL,
          system: systemPrompt,
          prompt: params.prompt,
        }),
        11000,
        'Gemini'
      );
      if (response.text && response.text.trim()) {
        console.info(`[SkillMap AI] Served text via gemini (${GEMINI_MODEL})`);
        return { text: response.text.trim(), provider: 'gemini' };
      }
      throw new Error('Gemini returned empty text.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`Gemini: ${msg}`);
      markCooldown('gemini');
      console.warn(`[SkillMap AI] Gemini unavailable, switching to NVIDIA Nemotron: ${msg}`);
    }
  } else if (process.env.GEMINI_API_KEY) {
    errors.push('Gemini: in cooldown');
  } else {
    errors.push('Gemini: GEMINI_API_KEY not configured');
  }

  // 2. Fallback 1: NVIDIA Nemotron
  if (process.env.NVIDIA_API_KEY && !isInCooldown('nvidia')) {
    try {
      const text = await callOpenAICompatible({
        endpoint: NVIDIA_ENDPOINT,
        apiKey: process.env.NVIDIA_API_KEY,
        model: NVIDIA_MODEL,
        systemPrompt,
        userPrompt: params.prompt,
        timeoutMs: 24000,
        extraBody: {
          chat_template_kwargs: { enable_thinking: false },
        },
      });
      console.info(`[SkillMap AI] Served text via nvidia (${NVIDIA_MODEL})`);
      return { text, provider: 'nvidia' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`NVIDIA: ${msg}`);
      if (/503|429|401|403|timed out/i.test(msg)) markCooldown('nvidia');
      console.warn(`[SkillMap AI] NVIDIA Nemotron failed, switching to Groq: ${msg}`);
    }
  } else if (!process.env.NVIDIA_API_KEY) {
    errors.push('NVIDIA: NVIDIA_API_KEY not configured');
  }

  // 3. Fallback 2: Groq
  if (process.env.GROQ_API_KEY) {
    for (const groqModel of GROQ_MODELS) {
      try {
        const text = await callOpenAICompatible({
          endpoint: GROQ_ENDPOINT,
          apiKey: process.env.GROQ_API_KEY,
          model: groqModel,
          systemPrompt,
          userPrompt: params.prompt,
          timeoutMs: 18000,
        });
        console.info(`[SkillMap AI] Served text via groq (${groqModel})`);
        return { text, provider: 'groq' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`Groq (${groqModel}): ${msg}`);
      }
    }
  } else {
    errors.push('Groq: GROQ_API_KEY not configured');
  }

  throw new Error(`All AI providers failed. ${errors.join(' | ')}`);
}

/**
 * Generates Zod-validated structured JSON trying Gemini -> NVIDIA Nemotron -> Groq.
 */
export async function generateStructuredWithFallback<T extends z.ZodTypeAny>(params: {
  prompt: string;
  schema: T;
  schemaExample: string;
  systemPrompt?: string;
}): Promise<{ data: z.infer<T>; provider: ProviderName }> {
  const errors: string[] = [];
  const systemPrompt =
    params.systemPrompt ||
    'You are a precise AI assistant. Always return valid JSON matching the requested schema with no extra commentary.';

  const jsonPrompt = `${params.prompt}

CRITICAL OUTPUT FORMAT:
Return ONLY a single valid JSON object (no markdown fences, no commentary, omit unknown optional fields instead of null) matching this exact structure:
${params.schemaExample}`;

  // 1. Primary: Google Gemini via Genkit structured output
  if (process.env.GEMINI_API_KEY && !isInCooldown('gemini')) {
    try {
      const response = await withTimeout(
        ai.generate({
          model: GEMINI_MODEL,
          system: systemPrompt,
          prompt: params.prompt,
          output: { schema: params.schema },
        }),
        11000,
        'Gemini'
      );
      if (response.output) {
        const validated = params.schema.parse(response.output);
        console.info(`[SkillMap AI] Served structured JSON via gemini (${GEMINI_MODEL})`);
        return { data: validated, provider: 'gemini' };
      }
      throw new Error('Gemini returned empty structured output.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`Gemini: ${msg}`);
      markCooldown('gemini');
      console.warn(`[SkillMap AI] Gemini unavailable, switching to NVIDIA Nemotron: ${msg}`);
    }
  } else if (process.env.GEMINI_API_KEY) {
    errors.push('Gemini: in cooldown');
  } else {
    errors.push('Gemini: GEMINI_API_KEY not configured');
  }

  // 2. Fallback 1: NVIDIA Nemotron
  if (process.env.NVIDIA_API_KEY && !isInCooldown('nvidia')) {
    try {
      const raw = await callOpenAICompatible({
        endpoint: NVIDIA_ENDPOINT,
        apiKey: process.env.NVIDIA_API_KEY,
        model: NVIDIA_MODEL,
        systemPrompt,
        userPrompt: jsonPrompt,
        timeoutMs: 24000,
        extraBody: {
          chat_template_kwargs: { enable_thinking: false },
        },
      });
      const parsed = JSON.parse(extractFirstJsonObject(raw));
      const validated = params.schema.parse(parsed);
      console.info(`[SkillMap AI] Served structured JSON via nvidia (${NVIDIA_MODEL})`);
      return { data: validated, provider: 'nvidia' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`NVIDIA: ${msg}`);
      if (/503|429|401|403|timed out/i.test(msg)) markCooldown('nvidia');
      console.warn(`[SkillMap AI] NVIDIA Nemotron failed, switching to Groq: ${msg}`);
    }
  } else if (!process.env.NVIDIA_API_KEY) {
    errors.push('NVIDIA: NVIDIA_API_KEY not configured');
  }

  // 3. Fallback 2: Groq
  if (process.env.GROQ_API_KEY) {
    for (const groqModel of GROQ_MODELS) {
      try {
        const raw = await callOpenAICompatible({
          endpoint: GROQ_ENDPOINT,
          apiKey: process.env.GROQ_API_KEY,
          model: groqModel,
          systemPrompt,
          userPrompt: jsonPrompt,
          jsonMode: true,
          timeoutMs: 18000,
        });
        const parsed = JSON.parse(extractFirstJsonObject(raw));
        const validated = params.schema.parse(parsed);
        console.info(`[SkillMap AI] Served structured JSON via groq (${groqModel})`);
        return { data: validated, provider: 'groq' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`Groq (${groqModel}): ${msg}`);
      }
    }
  } else {
    errors.push('Groq: GROQ_API_KEY not configured');
  }

  throw new Error(`All AI providers failed. ${errors.join(' | ')}`);
}
