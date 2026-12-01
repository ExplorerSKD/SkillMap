# SkillMap

**SkillMap** is an AI study workspace and knowledge-mapping application built with **Next.js 15**, **Genkit**, **Three.js**, and multi-provider LLM failover (**Google Gemini → NVIDIA Nemotron → Groq**). Enter any subject or upload a study document (`PDF`, `PPTX`, or text notes) to generate an interactive **2D / 3D Knowledge Graph**, summarize and query your materials, and test mastery with AI-graded step quizzes.

## Features

- **Interactive 2D & 3D Knowledge Graph (`/generate` → `/mindmap`)**:
  - **3D WebGL & 2D SVG Modes**: Orbit, pan, zoom, and switch seamlessly between a Three.js 3D spatial graph and a draggable 2D prerequisite graph.
  - **Connected Concepts & Prerequisites**: Maps `topic`, `module`, and `concept` nodes with directional `prerequisite`, `contains`, and cross-concept `related` edges.
  - **Node Inspector & On-Demand Explanations**: Click any node to inspect upstream prerequisites, unlocked concepts, AI concept notes (`provideBriefExplanation`), and jump directly to that step's quiz.
  - **Search & Edge Filtering**: Filter nodes by keyword or toggle between `All Links` and `Prerequisites`.
- **Learn From Your Documents (`/documents`)**:
  - **File & Notes Ingestion (`POST /api/documents/parse`)**: Upload `.pdf` (parsed via `unpdf`, with Gemini PDF OCR fallback for image-only PDFs), `.pptx` slides and speaker notes (parsed via `jszip`), `.txt` / `.md` / `.csv`, or paste lecture notes directly (up to 20 MB).
  - **Summarization & Topic Extraction**: Produces multi-paragraph summaries, numbered takeaways, and clickable `core` / `supporting` topic cards.
  - **Document Q&A**: Ask questions grounded in the uploaded document with cited page/slide excerpts and suggested starter prompts.
  - **Document-to-Roadmap & Notes Quiz**: Generate a full 3D Knowledge Graph roadmap (`/mindmap?docId=...`) or run a mixed quiz directly from the uploaded material.
- **AI Quiz & Automatic Evaluation**:
  - **Per-Step Assessments**: Completing a roadmap step (or clicking **Complete & Take Quiz**) opens an interactive quiz calibrated to `beginner`, `intermediate`, or `advanced` difficulty.
  - **Mixed Question Formats**: Generates multiple-choice (`mcq`) and open-ended (`short_answer`) questions.
  - **Auto-Grading & Mastery Sync**: Evaluates MCQs deterministically and grades short answers via AI with partial credit, score percentages, feedback, and explanations. Passing (`>= 60%`) marks the step mastered in the 2D/3D Knowledge Graph.
- **Curated Learning Resources Drawer**: Slide-over drawer listing topic-matched courses, videos, articles, books, and documentation tagged by difficulty and duration.
- **Automatic Multi-Provider AI Failover**: Routes requests through **Google Gemini** (`googleai/gemini-3.8-flash`) → **NVIDIA Nemotron** (`nvidia/nemotron-3.5-super-vl-120b-a12b`) → **Groq** (`openai/gpt-oss-120b` / `openai/gpt-oss-20b`), with a 2-minute cooldown when a provider is unavailable.
- **Local Student Session (`/login`, `/signup`, `/account`)**: Lightweight `localStorage`-backed profile (`AuthProvider`) with no external auth backend required.

## Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router), [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **AI & Orchestration**: [Genkit](https://firebase.google.com/docs/genkit) (`genkit`, `@genkit-ai/googleai`, `@genkit-ai/next`), Google Gemini (`googleai/gemini-3.8-flash`), NVIDIA NIM (`nvidia/nemotron-3.5-super-vl-120b-a12b`), Groq (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`)
- **3D & Graph Rendering**: [Three.js](https://threejs.org/) (`three`, `@types/three`, `OrbitControls`) + custom interactive SVG 2D canvas
- **Document Parsing**: [`unpdf`](https://github.com/unjs/unpdf) (`.pdf`), [`jszip`](https://stuk.github.io/jszip/) (`.pptx`)
- **Styling & UI**: [Tailwind CSS](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [Lucide Icons](https://lucide.dev/), `IBM Plex Sans` & `JetBrains Mono` (`next/font/google`)
- **Forms & Validation**: [React Hook Form](https://react-hook-form.com/), [Zod](https://zod.dev/)
- **Deployment / Analytics Config**: Firebase App Hosting (`apphosting.yaml`), `@vercel/analytics`

## Project Structure

```text
SkillMap/
├── docs/
│   └── blueprint.md                   # Initial app specification
├── src/
│   ├── ai/
│   │   ├── genkit.ts                  # Genkit & Gemini model configuration
│   │   ├── provider-router.ts         # Gemini -> NVIDIA Nemotron -> Groq failover router
│   │   ├── retry.ts                   # Transient error retry helper
│   │   ├── dev.ts                     # Genkit dev server entrypoint
│   │   ├── flows/
│   │   │   ├── generate-ai-mind-map.ts        # Generates roadmap steps, prerequisites & crossLinks
│   │   │   ├── generate-learning-resources.ts # Curates external learning resources
│   │   │   ├── provide-brief-explanations.ts  # Generates ~50-word node explanations
│   │   │   ├── document-flows.ts              # Summarizes documents & answers grounded Q&A
│   │   │   └── quiz-flows.ts                  # Generates MCQ/short-answer quizzes & grades answers
│   │   └── schemas/
│   │       ├── documents.ts           # Zod schemas for document analysis & Q&A
│   │       ├── learning-resources.ts  # Zod schemas for learning resources
│   │       ├── mind-map.ts            # Zod schemas for learning paths & cross-links
│   │       └── quiz.ts                # Zod schemas for quiz generation & evaluation
│   ├── app/
│   │   ├── page.tsx                   # Landing page with interactive graph preview
│   │   ├── layout.tsx                 # Root layout (IBM Plex Sans, JetBrains Mono, footer, toaster)
│   │   ├── globals.css                # Ink-Graphite Tailwind CSS theme variables
│   │   ├── generate/page.tsx          # Topic input & quick-preset launcher
│   │   ├── mindmap/page.tsx           # 2D/3D Knowledge Graph, step roadmap, quiz modal & resources
│   │   ├── documents/page.tsx         # Document Study Studio (upload, summary, Q&A, quiz, raw text)
│   │   ├── api/documents/parse/route.ts # Node.js upload parser for PDF, PPTX, TXT, MD & notes
│   │   ├── gemini/page.tsx            # Standalone AI prompt test route
│   │   ├── login/page.tsx             # Local session login page
│   │   ├── signup/page.tsx            # Local account signup page
│   │   ├── account/page.tsx           # Student profile & workspace shortcuts
│   │   ├── privacy/page.tsx           # Placeholder Privacy Policy
│   │   └── tos/page.tsx               # Placeholder Terms of Service
│   ├── components/
│   │   ├── app-header.tsx             # Sticky top bar & responsive navigation drawer
│   │   ├── app-footer.tsx             # Footer with workspace and legal links
│   │   ├── AppFooter.tsx              # Re-export wrapper for app-footer
│   │   ├── knowledge-graph.tsx        # Three.js 3D & SVG 2D Knowledge Graph + Node Inspector
│   │   ├── mind-map.tsx               # Numbered roadmap cards, concept popovers & quiz triggers
│   │   ├── step-quiz-panel.tsx        # Shared MCQ + short-answer quiz & grading UI
│   │   └── ui/                        # Reusable Radix/shadcn UI primitives
│   ├── context/
│   │   └── auth-context.tsx           # localStorage-persisted AuthProvider
│   ├── hooks/
│   │   └── use-toast.ts               # Toast notification hook
│   └── lib/
│       ├── knowledge-graph.ts         # Deterministic DAG & 2D/3D coordinate graph builder
│       ├── study-storage.ts           # localStorage helpers for documents, progress & roadmaps
│       ├── gemini.ts                  # Server action helper (askGemini)
│       └── utils.ts                   # Class name merge utility (cn)
├── apphosting.yaml                    # Firebase App Hosting runtime config
├── components.json                    # shadcn/ui configuration
├── next.config.ts                     # Next.js configuration
├── tailwind.config.ts                 # Tailwind theme extensions
├── tsconfig.json                      # TypeScript compiler configuration
└── package.json
```

## AI Flows & Endpoints Overview

All AI server actions route through `generateStructuredWithFallback` or `generateTextWithFallback` in `src/ai/provider-router.ts`:

1. **`generateAiMindMap`** (`src/ai/flows/generate-ai-mind-map.ts`) — Generates 5–6 ordered steps (`stepId`, `title`, `description`, `level`, `prerequisiteStepIds`, `keyConcepts`) plus `crossLinks` from a topic or uploaded document context.
2. **`generateLearningResources`** (`src/ai/flows/generate-learning-resources.ts`) — Returns 3–5 curated external learning resources (`course`, `video`, `article`, `book`, `documentation`), falling back to an empty list if all providers fail.
3. **`provideBriefExplanation`** (`src/ai/flows/provide-brief-explanations.ts`) — Returns a ~50-word explanation for any selected graph node or concept chip.
4. **`analyzeDocument` & `askDocumentQuestion`** (`src/ai/flows/document-flows.ts`) — Summarizes uploaded materials, extracts core/supporting topics, suggests starter questions, and answers follow-up questions with cited excerpts.
5. **`generateStepQuiz` & `evaluateQuizAnswers`** (`src/ai/flows/quiz-flows.ts`) — Generates mixed MCQ + short-answer quizzes at the chosen difficulty level and evaluates answers with per-question feedback, scores, and explanations.
6. **`POST /api/documents/parse`** (`src/app/api/documents/parse/route.ts`) — Extracts text from `.pdf`, `.pptx`, `.txt`, `.md`, `.csv`, or pasted notes and runs `analyzeDocument`.

## Getting Started

### Prerequisites

- **Node.js** 18 or later (Node 20+ recommended; `@types/node` targets `^20`)
- **npm**
- At least one configured AI provider key (Google Gemini recommended as primary, with NVIDIA NIM and Groq for automatic failover):
  - **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)
  - **NVIDIA API key** from [NVIDIA Build](https://build.nvidia.com/) (optional fallback)
  - **Groq API key** from [Groq Console](https://console.groq.com/keys) (optional secondary fallback)

### 1. Clone the repository

```bash
git clone https://github.com/ExplorerSKD/SkillMap.git
cd SkillMap
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root (ignored by `.gitignore` via `.env*`):

```env
GEMINI_API_KEY=your_gemini_api_key_here
NVIDIA_API_KEY=your_nvidia_api_key_here
GROQ_API_KEY=your_groq_api_key_here
```

> **Note:** `next.config.ts` also passes through optional Firebase client variables (`NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`) if you integrate Firebase later.

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional: Run the Genkit Developer UI

To inspect and test the Genkit flows directly:

```bash
npm run genkit:dev
```

Or run Genkit with file watching:

```bash
npm run genkit:watch
```

## Available Scripts

| Script | Command | Description |
| --- | --- | --- |
| `dev` | `npm run dev` | Starts the Next.js dev server on port `3000` |
| `genkit:dev` | `npm run genkit:dev` | Launches the Genkit developer UI for `src/ai/dev.ts` |
| `genkit:watch` | `npm run genkit:watch` | Launches Genkit dev UI in watch mode |
| `build` | `npm run build` | Creates a production build (`next build`) |
| `start` | `npm run start` | Runs the production Next.js server on port `3000` |
| `lint` | `npm run lint` | Runs ESLint via `next lint` |
| `typecheck` | `npm run typecheck` | Runs TypeScript type checking (`tsc --noEmit`) |

## Current Project Notes

- **Client-Side Persistence**: Uploaded document libraries, cached document roadmaps, step completion/quiz scores, and local user sessions are stored in browser `localStorage` (`src/lib/study-storage.ts`, `src/context/auth-context.tsx`) with no external database required.
- **Document Format Support**: `.pdf`, `.pptx`, `.txt`, `.md`, and `.csv` files are parsed directly; legacy binary `.ppt` files return an error prompting export to `.pptx` or `.pdf`.
- **Environment Security**: Keep live API keys only in `.env.local` (untracked) rather than `.env` if `.env` is tracked in git.
- **Build & Legal Placeholders**: `next.config.ts` sets `typescript.ignoreBuildErrors: true` and `eslint.ignoreDuringBuilds: true`, and `/privacy` / `/tos` contain starter placeholder copy.

## License

This project is licensed under the [MIT License](LICENSE).
