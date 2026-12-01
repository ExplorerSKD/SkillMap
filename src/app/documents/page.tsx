'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  FileUp,
  Loader2,
  MessageSquare,
  Network,
  Send,
  Trash2,
} from 'lucide-react';
import { askDocumentQuestion } from '@/ai/flows/document-flows';
import type { DocumentChatMessage } from '@/ai/schemas/documents';
import { AppHeader } from '@/components/app-header';
import { StepQuizPanel } from '@/components/step-quiz-panel';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  loadStoredDocuments,
  removeStoredDocument,
  saveStoredDocument,
  type StoredDocument,
} from '@/lib/study-storage';
import { parsePptxData } from '@/lib/pptx-parser';
import { cn } from '@/lib/utils';

type ChatEntry = DocumentChatMessage & {
  citedSections?: string[];
};

export default function DocumentsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [documents, setDocuments] = useState<StoredDocument[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [uploadMode, setUploadMode] = useState<'file' | 'notes'>('file');
  const [notesTitle, setNotesTitle] = useState('');
  const [notesBody, setNotesBody] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [questionInput, setQuestionInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [chatsByDoc, setChatsByDoc] = useState<Record<string, ChatEntry[]>>({});

  useEffect(() => {
    const saved = loadStoredDocuments();
    setDocuments(saved);
    if (saved.length > 0) {
      setActiveDocId(saved[0].id);
    }
  }, []);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? documents[0] ?? null;
  const activeChat = activeDoc ? chatsByDoc[activeDoc.id] ?? [] : [];

  const handleUploadPayload = async (formData: FormData) => {
    setIsProcessing(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 55000);
    try {
      const response = await fetch('/api/documents/parse', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
      const rawBody = await response.text();
      let payload: { error?: string } & Partial<StoredDocument> = {};
      try {
        payload = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        payload = {};
      }

      if (!response.ok) {
        if (response.status === 413) {
          throw new Error(
            'This file exceeds the 4.5 MB serverless upload limit. Try a smaller PDF, export as .pptx, or paste the chapter text.'
          );
        }
        throw new Error(
          payload.error || rawBody.slice(0, 180) || 'Could not analyze document.'
        );
      }

      const stored = payload as StoredDocument;
      const updated = saveStoredDocument(stored);
      setDocuments(updated);
      setActiveDocId(stored.id);
      setNotesTitle('');
      setNotesBody('');
      toast({
        title: 'Document processed',
        description: `Extracted ${stored.analysis.extractedTopics.length} topics from ${stored.fileName}.`,
      });
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Document analysis timed out. Try a smaller file or paste a section of notes.'
          : err instanceof Error
          ? err.message
          : 'Unable to parse file.';
      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: msg,
      });
    } finally {
      clearTimeout(timeoutId);
      setIsProcessing(false);
    }
  };

  const handleFileSelect = async (file: File | undefined) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    const VERCEL_SAFE_BYTES = 3.8 * 1024 * 1024;

    if (file.size > VERCEL_SAFE_BYTES && lower.endsWith('.pptx')) {
      try {
        setIsProcessing(true);
        const buf = await file.arrayBuffer();
        const pptx = await parsePptxData(buf);
        if (!pptx.text || pptx.text.trim().length < 20) {
          throw new Error('Could not find readable slide text inside this .pptx file.');
        }
        const fd = new FormData();
        fd.append('rawText', pptx.text.slice(0, 60000));
        fd.append('title', file.name);
        fd.append('fileType', 'PPTX');
        fd.append('unitLabel', 'slides');
        fd.append('unitCount', String(pptx.slideCount || 1));
        await handleUploadPayload(fd);
      } catch (err) {
        setIsProcessing(false);
        toast({
          variant: 'destructive',
          title: 'Upload failed',
          description:
            err instanceof Error ? err.message : 'Unable to parse .pptx file.',
        });
      }
      return;
    }

    if (
      file.size > VERCEL_SAFE_BYTES &&
      (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv'))
    ) {
      const text = await file.text();
      const fd = new FormData();
      fd.append('rawText', text.slice(0, 60000));
      fd.append('title', file.name);
      fd.append('fileType', lower.endsWith('.md') ? 'Markdown' : 'Text');
      fd.append('unitLabel', 'sections');
      await handleUploadPayload(fd);
      return;
    }

    const fd = new FormData();
    fd.append('file', file);
    await handleUploadPayload(fd);
  };

  const handleNotesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (notesBody.trim().length < 20) {
      toast({
        variant: 'destructive',
        title: 'Notes too short',
        description: 'Paste at least a short paragraph of study notes.',
      });
      return;
    }
    const fd = new FormData();
    fd.append('rawText', notesBody.trim());
    fd.append('title', notesTitle.trim() || 'Pasted Study Notes');
    await handleUploadPayload(fd);
  };

  const handleAskQuestion = async (promptText?: string) => {
    if (!activeDoc) return;
    const q = (promptText ?? questionInput).trim();
    if (!q || isAsking) return;

    setQuestionInput('');
    const currentHistory = chatsByDoc[activeDoc.id] ?? [];
    const userTurn: ChatEntry = { role: 'user', content: q };
    setChatsByDoc((prev) => ({
      ...prev,
      [activeDoc.id]: [...currentHistory, userTurn],
    }));

    setIsAsking(true);
    try {
      const res = await askDocumentQuestion({
        documentTitle: activeDoc.analysis.title || activeDoc.fileName,
        documentContent: activeDoc.content,
        question: q,
        history: currentHistory.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });

      const assistantTurn: ChatEntry = {
        role: 'assistant',
        content: res.answer,
        citedSections: res.citedSections,
      };
      setChatsByDoc((prev) => ({
        ...prev,
        [activeDoc.id]: [...(prev[activeDoc.id] ?? []), assistantTurn],
      }));
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Q&A failed',
        description:
          err instanceof Error ? err.message : 'Could not answer question.',
      });
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="container flex-grow py-8">
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-6 md:flex-row md:items-end">
          <div className="space-y-1">
            <p className="font-mono text-xs text-muted-foreground">
              Document Study Studio
            </p>
            <h1 className="font-headline text-2xl font-medium tracking-tight sm:text-3xl">
              Learn from your PDFs, slides, and notes
            </h1>
            <p className="text-sm text-muted-foreground">
              Upload course material to summarize key concepts, extract topics,
              ask grounded questions, generate a 3D knowledge graph, or take a quiz.
            </p>
          </div>
          {activeDoc && (
            <Button
              type="button"
              size="lg"
              className="shrink-0"
              onClick={() =>
                router.push(
                  `/mindmap?docId=${encodeURIComponent(activeDoc.id)}`
                )
              }
            >
              <Network className="mr-2 h-4 w-4" strokeWidth={1.5} />
              Generate 3D Roadmap from Document
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-sm font-medium text-foreground">
                  Add study material
                </h2>
                <div className="inline-flex rounded-md border border-border bg-background p-0.5">
                  <button
                    type="button"
                    onClick={() => setUploadMode('file')}
                    className={cn(
                      'rounded px-2.5 py-1 text-xs transition-colors',
                      uploadMode === 'file'
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Upload file
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadMode('notes')}
                    className={cn(
                      'rounded px-2.5 py-1 text-xs transition-colors',
                      uploadMode === 'notes'
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Paste notes
                  </button>
                </div>
              </div>

              {uploadMode === 'file' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    void handleFileSelect(file);
                  }}
                  className={cn(
                    'rounded-lg border border-dashed p-6 text-center transition-colors',
                    isDragging
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-background/60 hover:border-foreground/25'
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.pptx,.txt,.md,.csv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handleFileSelect(file);
                      e.target.value = '';
                    }}
                  />
                  <FileUp
                    className="mx-auto mb-3 h-6 w-6 text-muted-foreground"
                    strokeWidth={1.5}
                  />
                  <p className="text-sm font-medium text-foreground">
                    {isProcessing
                      ? 'Extracting and summarizing...'
                      : 'Drop a PDF, PPTX, or TXT file'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Supports lecture PDFs, PowerPoint (.pptx), Markdown, and text notes up to 20 MB
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    disabled={isProcessing}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2
                          className="mr-2 h-3.5 w-3.5 animate-spin"
                          strokeWidth={1.5}
                        />
                        Analyzing...
                      </>
                    ) : (
                      'Choose file'
                    )}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleNotesSubmit} className="space-y-3">
                  <Input
                    value={notesTitle}
                    onChange={(e) => setNotesTitle(e.target.value)}
                    placeholder="Title (e.g., Week 4 — Virtual Memory)"
                    disabled={isProcessing}
                    className="bg-background text-sm"
                  />
                  <Textarea
                    value={notesBody}
                    onChange={(e) => setNotesBody(e.target.value)}
                    placeholder="Paste lecture notes, syllabus excerpts, or textbook paragraphs..."
                    rows={7}
                    disabled={isProcessing}
                    className="bg-background text-sm"
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2
                          className="mr-2 h-4 w-4 animate-spin"
                          strokeWidth={1.5}
                        />
                        Analyzing notes...
                      </>
                    ) : (
                      'Analyze Notes'
                    )}
                  </Button>
                </form>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-sm font-medium text-foreground">
                  Uploaded library
                </h2>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {documents.length}
                </span>
              </div>

              {documents.length === 0 ? (
                <p className="text-xs leading-5 text-muted-foreground">
                  No documents analyzed yet. Upload a PDF, slide deck, or paste notes above.
                </p>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc) => {
                    const isSelected = activeDoc?.id === doc.id;
                    return (
                      <div
                        key={doc.id}
                        className={cn(
                          'group flex items-start justify-between gap-2 rounded-lg border p-3 transition-colors',
                          isSelected
                            ? 'border-primary/60 bg-secondary'
                            : 'border-border bg-background hover:border-foreground/20'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveDocId(doc.id)}
                          className="flex-1 text-left space-y-1"
                        >
                          <p className="line-clamp-1 text-sm font-medium text-foreground">
                            {doc.analysis.title || doc.fileName}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {doc.fileType} · {doc.unitCount} {doc.unitLabel} ·{' '}
                            {doc.wordCount} words
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = removeStoredDocument(doc.id);
                            setDocuments(next);
                            if (activeDocId === doc.id) {
                              setActiveDocId(next[0]?.id ?? null);
                            }
                          }}
                          className="rounded p-1 text-muted-foreground opacity-70 transition-colors hover:text-destructive hover:opacity-100"
                          aria-label={`Delete ${doc.fileName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          <section className="lg:col-span-8">
            {!activeDoc ? (
              <div className="flex min-h-[460px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 p-10 text-center">
                <FileText
                  className="mb-4 h-8 w-8 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <h2 className="font-headline text-xl font-medium">
                  Upload a study document to get started
                </h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  SkillMap parses PDFs, PowerPoint decks (.pptx), and text notes
                  so you can read summaries, extract prerequisite topics, ask
                  questions, and test yourself.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="font-mono text-[11px]">
                        {activeDoc.fileType}
                      </Badge>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {activeDoc.unitCount} {activeDoc.unitLabel} ·{' '}
                        {activeDoc.wordCount} words
                      </span>
                    </div>
                    <h2 className="font-headline text-2xl font-medium">
                      {activeDoc.analysis.title}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Source: {activeDoc.fileName}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      router.push(
                        `/mindmap?docId=${encodeURIComponent(activeDoc.id)}`
                      )
                    }
                  >
                    <Network className="mr-2 h-4 w-4 text-primary" strokeWidth={1.5} />
                    Open Roadmap Graph
                  </Button>
                </div>

                <Tabs defaultValue="summary" className="space-y-5">
                  <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 bg-background">
                    <TabsTrigger value="summary" className="gap-1.5 text-xs">
                      <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Summary & Topics
                    </TabsTrigger>
                    <TabsTrigger value="qa" className="gap-1.5 text-xs">
                      <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Ask Questions
                    </TabsTrigger>
                    <TabsTrigger value="quiz" className="gap-1.5 text-xs">
                      <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Notes Quiz
                    </TabsTrigger>
                    <TabsTrigger value="raw" className="gap-1.5 text-xs">
                      <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Extracted Text
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="summary" className="space-y-6">
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium text-foreground">
                        Document Summary
                      </h3>
                      <p className="whitespace-pre-line text-sm leading-6 text-muted-foreground">
                        {activeDoc.analysis.summary}
                      </p>
                    </div>

                    <div className="space-y-2.5 border-t border-border pt-5">
                      <h3 className="text-sm font-medium text-foreground">
                        Key Takeaways
                      </h3>
                      <ul className="space-y-2">
                        {activeDoc.analysis.keyTakeaways.map((point, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm leading-6 text-muted-foreground"
                          >
                            <span className="mt-1 font-mono text-xs text-primary tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-3 border-t border-border pt-5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-foreground">
                          Extracted Topics ({activeDoc.analysis.extractedTopics.length})
                        </h3>
                        <span className="text-xs text-muted-foreground">
                          Click any topic to explore its standalone graph
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {activeDoc.analysis.extractedTopics.map((topic, i) => (
                          <Link
                            key={i}
                            href={`/mindmap?topic=${encodeURIComponent(topic.name)}`}
                            className="group rounded-lg border border-border bg-background p-3.5 transition-colors hover:border-primary/50"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-medium text-foreground group-hover:text-primary">
                                {topic.name}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <Badge
                                  variant={
                                    topic.relevance === 'core'
                                      ? 'secondary'
                                      : 'outline'
                                  }
                                  className="text-[10px] capitalize"
                                >
                                  {topic.relevance}
                                </Badge>
                                <ArrowRight
                                  className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary"
                                  strokeWidth={1.5}
                                />
                              </div>
                            </div>
                            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                              {topic.description}
                            </p>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="qa" className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {activeDoc.analysis.suggestedQuestions.map((sq, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={isAsking}
                          onClick={() => void handleAskQuestion(sq)}
                          className="rounded-md border border-border bg-background px-2.5 py-1.5 text-left text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                        >
                          {sq}
                        </button>
                      ))}
                    </div>

                    <div className="h-[340px] space-y-3 overflow-y-auto rounded-lg border border-border bg-background p-4 custom-scrollbar">
                      {activeChat.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center text-center">
                          <MessageSquare
                            className="mb-2 h-6 w-6 text-muted-foreground"
                            strokeWidth={1.5}
                          />
                          <p className="text-sm text-foreground">
                            Ask anything about {activeDoc.analysis.title}
                          </p>
                          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                            Answers are grounded in your uploaded pages/slides with cited excerpts.
                          </p>
                        </div>
                      ) : (
                        activeChat.map((msg, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              'rounded-lg p-3.5 text-sm leading-6',
                              msg.role === 'user'
                                ? 'ml-8 border border-primary/30 bg-secondary text-foreground'
                                : 'mr-8 border border-border bg-card text-foreground'
                            )}
                          >
                            <p className="mb-1 font-mono text-[11px] text-muted-foreground">
                              {msg.role === 'user' ? 'You' : 'SkillMap Tutor'}
                            </p>
                            <p className="whitespace-pre-line">{msg.content}</p>
                            {msg.citedSections && msg.citedSections.length > 0 && (
                              <div className="mt-2.5 border-t border-border pt-2 space-y-1">
                                <p className="font-mono text-[10px] text-muted-foreground">
                                  Referenced excerpts:
                                </p>
                                {msg.citedSections.map((cite, cIdx) => (
                                  <p
                                    key={cIdx}
                                    className="text-xs text-muted-foreground"
                                  >
                                    • {cite}
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                      {isAsking && (
                        <div className="mr-8 flex items-center gap-2 rounded-lg border border-border bg-card p-3.5 text-xs text-muted-foreground">
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            strokeWidth={1.5}
                          />
                          Reading document context...
                        </div>
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleAskQuestion();
                      }}
                      className="flex gap-2"
                    >
                      <Input
                        value={questionInput}
                        onChange={(e) => setQuestionInput(e.target.value)}
                        placeholder="Ask a question about this document..."
                        disabled={isAsking}
                        className="bg-background"
                      />
                      <Button
                        type="submit"
                        disabled={isAsking || !questionInput.trim()}
                      >
                        <Send className="mr-2 h-4 w-4" strokeWidth={1.5} />
                        Ask
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="quiz">
                    <StepQuizPanel
                      topic={activeDoc.analysis.title}
                      stepTitle={`${activeDoc.analysis.title} — Study Check`}
                      stepDescription={activeDoc.analysis.summary}
                      keyConcepts={activeDoc.analysis.extractedTopics.map(
                        (t) => t.name
                      )}
                      sourceContent={activeDoc.content}
                      questionCount={5}
                    />
                  </TabsContent>

                  <TabsContent value="raw">
                    <div className="max-h-[460px] overflow-y-auto rounded-lg border border-border bg-background p-4 font-mono text-xs leading-6 text-muted-foreground whitespace-pre-wrap custom-scrollbar">
                      {activeDoc.content}
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
