/**
 * @fileOverview Shared schemas for document analysis and Q&A.
 */
import { z } from 'genkit';

const RelevanceSchema = z.preprocess(
  (val) => (typeof val === 'string' ? val.toLowerCase().trim() : val),
  z.enum(['core', 'supporting'])
);

export const AnalyzeDocumentInputSchema = z.object({
  fileName: z.string(),
  fileType: z.string(),
  content: z.string().min(20, 'Document text is too short to analyze.'),
});
export type AnalyzeDocumentInput = z.infer<typeof AnalyzeDocumentInputSchema>;

export const ExtractedTopicSchema = z.object({
  name: z.string(),
  relevance: RelevanceSchema,
  description: z.string(),
});
export type ExtractedTopic = z.infer<typeof ExtractedTopicSchema>;

export const AnalyzeDocumentOutputSchema = z.object({
  title: z.string(),
  summary: z.string(),
  keyTakeaways: z.array(z.string()),
  extractedTopics: z.array(ExtractedTopicSchema),
  suggestedQuestions: z.array(z.string()),
});
export type AnalyzeDocumentOutput = z.infer<typeof AnalyzeDocumentOutputSchema>;

export const DocumentChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});
export type DocumentChatMessage = z.infer<typeof DocumentChatMessageSchema>;

export const AskDocumentInputSchema = z.object({
  documentTitle: z.string(),
  documentContent: z.string(),
  question: z.string().min(2),
  history: z.array(DocumentChatMessageSchema).optional(),
});
export type AskDocumentInput = z.infer<typeof AskDocumentInputSchema>;

export const AskDocumentOutputSchema = z.object({
  answer: z.string(),
  citedSections: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? []),
});
export type AskDocumentOutput = z.infer<typeof AskDocumentOutputSchema>;
