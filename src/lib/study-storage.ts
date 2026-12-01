import type { AnalyzeDocumentOutput } from '@/ai/schemas/documents';
import type { LearningPath } from '@/ai/schemas/mind-map';

export type StoredDocument = {
  id: string;
  fileName: string;
  fileType: string;
  unitLabel: string;
  unitCount: number;
  wordCount: number;
  content: string;
  analysis: AnalyzeDocumentOutput;
  createdAt: string;
};

export type StepProgressEntry = {
  completed: boolean;
  lastScore?: number;
  lastDifficulty?: 'beginner' | 'intermediate' | 'advanced';
};

const DOCS_KEY = 'skillmap_documents_v1';
const PROGRESS_KEY = 'skillmap_progress_v1';
const DOC_ROADMAP_CACHE_KEY = 'skillmap_doc_roadmaps_v1';

export function loadStoredDocuments(): StoredDocument[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DOCS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredDocument(doc: StoredDocument): StoredDocument[] {
  const existing = loadStoredDocuments().filter((d) => d.id !== doc.id);
  const next = [doc, ...existing].slice(0, 8);
  try {
    window.localStorage.setItem(DOCS_KEY, JSON.stringify(next));
  } catch {
    // Fallback: keep only latest 2 docs if localStorage quota is tight
    try {
      window.localStorage.setItem(DOCS_KEY, JSON.stringify(next.slice(0, 2)));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function removeStoredDocument(docId: string): StoredDocument[] {
  const next = loadStoredDocuments().filter((d) => d.id !== docId);
  try {
    window.localStorage.setItem(DOCS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function getStoredDocumentById(docId: string): StoredDocument | null {
  return loadStoredDocuments().find((d) => d.id === docId) ?? null;
}

export function loadTopicProgress(
  mapKey: string
): Record<string, StepProgressEntry> {
  if (typeof window === 'undefined' || !mapKey) return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const all = JSON.parse(raw) as Record<
      string,
      Record<string, StepProgressEntry>
    >;
    return all[mapKey] ?? {};
  } catch {
    return {};
  }
}

export function saveStepProgress(
  mapKey: string,
  stepId: string,
  entry: StepProgressEntry
): Record<string, StepProgressEntry> {
  if (typeof window === 'undefined' || !mapKey) return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    const all: Record<string, Record<string, StepProgressEntry>> = raw
      ? JSON.parse(raw)
      : {};
    const current = all[mapKey] ?? {};
    const updatedMap = {
      ...current,
      [stepId]: entry,
    };
    all[mapKey] = updatedMap;
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
    return updatedMap;
  } catch {
    return {};
  }
}

export function getCachedDocumentRoadmap(docId: string): LearningPath | null {
  if (typeof window === 'undefined' || !docId) return null;
  try {
    const raw = window.localStorage.getItem(DOC_ROADMAP_CACHE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, LearningPath>;
    return all[docId] ?? null;
  } catch {
    return null;
  }
}

export function cacheDocumentRoadmap(docId: string, path: LearningPath): void {
  if (typeof window === 'undefined' || !docId) return;
  try {
    const raw = window.localStorage.getItem(DOC_ROADMAP_CACHE_KEY);
    const all: Record<string, LearningPath> = raw ? JSON.parse(raw) : {};
    all[docId] = path;
    window.localStorage.setItem(DOC_ROADMAP_CACHE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
}
