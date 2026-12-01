'use server';
/**
 * @fileOverview Genkit flows for summarizing uploaded student documents, extracting topics, and answering grounded questions.
 * Automatically falls back Gemini -> NVIDIA Nemotron -> Groq.
 */

import { ai } from '@/ai/genkit';
import { generateStructuredWithFallback } from '@/ai/provider-router';
import {
  AnalyzeDocumentInputSchema,
  AnalyzeDocumentOutputSchema,
  AskDocumentInputSchema,
  AskDocumentOutputSchema,
  type AnalyzeDocumentInput,
  type AnalyzeDocumentOutput,
  type AskDocumentInput,
  type AskDocumentOutput,
} from '@/ai/schemas/documents';

const ANALYZE_DOC_SCHEMA_EXAMPLE = `{
  "title": "string",
  "summary": "2-3 crisp paragraphs",
  "keyTakeaways": ["takeaway 1", "takeaway 2", "takeaway 3", "takeaway 4"],
  "extractedTopics": [
    {
      "name": "Topic Name",
      "relevance": "core" | "supporting",
      "description": "1 sentence description"
    }
  ],
  "suggestedQuestions": ["question 1", "question 2", "question 3", "question 4"]
}`;

const ASK_DOC_SCHEMA_EXAMPLE = `{
  "answer": "Clear grounded answer based strictly on the document",
  "citedSections": ["Short quote or page/slide reference"]
}`;

function sampleDocumentExcerpt(content: string, maxChars: number): string {
  if (content.length <= maxChars) return content;
  const headSize = Math.floor(maxChars * 0.55);
  const midSize = Math.floor(maxChars * 0.25);
  const tailSize = maxChars - headSize - midSize;
  const midStart = Math.max(headSize, Math.floor((content.length - midSize) / 2));

  return [
    content.slice(0, headSize),
    '\n\n[...middle section excerpt...]\n\n',
    content.slice(midStart, midStart + midSize),
    '\n\n[...closing section excerpt...]\n\n',
    content.slice(content.length - tailSize),
  ].join('');
}

export async function analyzeDocument(
  input: AnalyzeDocumentInput
): Promise<AnalyzeDocumentOutput> {
  return analyzeDocumentFlow(input);
}

export async function askDocumentQuestion(
  input: AskDocumentInput
): Promise<AskDocumentOutput> {
  return askDocumentQuestionFlow(input);
}

const analyzeDocumentFlow = ai.defineFlow(
  {
    name: 'analyzeDocumentFlow',
    inputSchema: AnalyzeDocumentInputSchema,
    outputSchema: AnalyzeDocumentOutputSchema,
  },
  async (input) => {
    const excerpt = sampleDocumentExcerpt(input.content, 14000);
    const prompt = `You are an expert academic study assistant analyzing a student's uploaded document.

File Name: ${input.fileName}
File Type: ${input.fileType}

Document Content:
${excerpt}

Tasks:
1. Infer a clean, concise document title.
2. Write a structured, accurate summary (2-3 crisp paragraphs) covering the main thesis, core concepts, and key mechanisms.
3. List 4 to 6 concrete keyTakeaways.
4. Extract 5 to 8 distinct study topics ("extractedTopics"), tagging each relevance strictly as lowercase "core" or "supporting" with a 1-sentence description.
5. Suggest 4 helpful study questions ("suggestedQuestions") the student can ask about this material.

Ground everything strictly in the provided document text.`;

    const { data } = await generateStructuredWithFallback({
      prompt,
      schema: AnalyzeDocumentOutputSchema,
      schemaExample: ANALYZE_DOC_SCHEMA_EXAMPLE,
    });
    return data;
  }
);

const askDocumentQuestionFlow = ai.defineFlow(
  {
    name: 'askDocumentQuestionFlow',
    inputSchema: AskDocumentInputSchema,
    outputSchema: AskDocumentOutputSchema,
  },
  async (input) => {
    const excerpt = sampleDocumentExcerpt(input.documentContent, 18000);
    const historyBlock =
      input.history && input.history.length > 0
        ? `\nPrior Conversation:\n${input.history
            .map((m) => `- ${m.role}: ${m.content}`)
            .join('\n')}\n`
        : '';

    const prompt = `You are a study tutor answering a student's question using ONLY the uploaded document below.

Document Title: ${input.documentTitle}

Document Content:
${excerpt}
${historyBlock}
Student Question: ${input.question}

Instructions:
- Answer clearly, concisely, and accurately based on the document content.
- If the answer is not covered in the document, say so honestly instead of guessing.
- In "citedSections", list 1 to 3 short direct quotes, page numbers, or slide markers from the document that support your answer.`;

    const { data } = await generateStructuredWithFallback({
      prompt,
      schema: AskDocumentOutputSchema,
      schemaExample: ASK_DOC_SCHEMA_EXAMPLE,
    });
    return data;
  }
);
