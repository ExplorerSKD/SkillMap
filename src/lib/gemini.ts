// src/lib/gemini.ts
import { genkit } from "genkit";
import { googleAI } from "@genkit-ai/googleai";

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env.GEMINI_API_KEY!,
    }),
  ],
});

export async function askGemini(prompt: string) {
  const response = await ai.generate({
    model: "gemini-1.5-flash",
    prompt,
  });
  return response.outputText;
}
