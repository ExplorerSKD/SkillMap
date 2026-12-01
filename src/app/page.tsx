'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart2,
  Bot,
  Box,
  Brain,
  Check,
  Clock,
  Code2,
  Cpu,
  Crown,
  Database,
  FileText,
  GitBranch,
  Globe,
  Info,
  Layers,
  Network,
  Play,
  Rocket,
  Route,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppHeader } from '@/components/app-header';
import { cn } from '@/lib/utils';

type PreviewNode = {
  id: string;
  label: string;
  prerequisite: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  summary: string;
  tone: 'emerald' | 'cyan' | 'blue' | 'violet';
  x: number;
  y: number;
  x3d: number;
  y3d: number;
  icon: 'layers' | 'clock' | 'network' | 'branch' | 'route';
};

const previewNodes: PreviewNode[] = [
  {
    id: 'memory',
    label: 'Memory & Arrays',
    prerequisite: 'None (Root)',
    difficulty: 'Easy',
    summary:
      'Contiguous storage, index addressing, and cache-friendly sequential traversal.',
    tone: 'emerald',
    x: 22,
    y: 30,
    x3d: 26,
    y3d: 22,
    icon: 'layers',
  },
  {
    id: 'complexity',
    label: 'Time & Space',
    prerequisite: 'Memory & Arrays',
    difficulty: 'Easy',
    summary:
      'Asymptotic Big-O notation, recursion call-stack depth, and memory trade-offs.',
    tone: 'blue',
    x: 26,
    y: 66,
    x3d: 18,
    y3d: 64,
    icon: 'clock',
  },
  {
    id: 'algorithms',
    label: 'Graph Algorithms',
    prerequisite: 'Time & Space',
    difficulty: 'Easy',
    summary:
      'Algorithms for processing graphs, such as traversal and shortest path algorithms.',
    tone: 'cyan',
    x: 54,
    y: 48,
    x3d: 52,
    y3d: 46,
    icon: 'network',
  },
  {
    id: 'traversals',
    label: 'Graph Traversals',
    prerequisite: 'Graph Algorithms',
    difficulty: 'Medium',
    summary:
      'Breadth-first queue exploration and depth-first topological dependency sorting.',
    tone: 'violet',
    x: 82,
    y: 26,
    x3d: 82,
    y3d: 22,
    icon: 'branch',
  },
  {
    id: 'shortest',
    label: 'Shortest Path',
    prerequisite: 'Graph Algorithms',
    difficulty: 'Medium',
    summary:
      'Weighted edge relaxation via Dijkstra priority queues and Bellman-Ford passes.',
    tone: 'emerald',
    x: 82,
    y: 72,
    x3d: 78,
    y3d: 76,
    icon: 'route',
  },
];

const previewEdges: Array<{
  from: string;
  to: string;
  dashed?: boolean;
  color: string;
}> = [
  { from: 'memory', to: 'algorithms', dashed: true, color: '#10B981' },
  { from: 'complexity', to: 'algorithms', dashed: true, color: '#0EA5E9' },
  { from: 'algorithms', to: 'traversals', dashed: false, color: '#8B5CF6' },
  { from: 'algorithms', to: 'shortest', dashed: false, color: '#10B981' },
];

const popularTopics = [
  {
    label: 'Data Structures & Algorithms',
    icon: Code2,
    iconColor: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    label: 'Operating Systems',
    icon: Cpu,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    label: 'Machine Learning',
    icon: Brain,
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
  {
    label: 'Computer Networks',
    icon: Globe,
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  {
    label: 'Database Systems',
    icon: Database,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
];

function NodeIcon({
  kind,
  className,
}: {
  kind: PreviewNode['icon'];
  className?: string;
}) {
  switch (kind) {
    case 'layers':
      return <Layers className={className} strokeWidth={1.8} />;
    case 'clock':
      return <Clock className={className} strokeWidth={1.8} />;
    case 'network':
      return <Network className={className} strokeWidth={1.8} />;
    case 'branch':
      return <GitBranch className={className} strokeWidth={1.8} />;
    case 'route':
      return <Route className={className} strokeWidth={1.8} />;
  }
}

export default function WelcomePage() {
  const [activeId, setActiveId] = useState<string>('algorithms');
  const [previewMode, setPreviewMode] = useState<'2d' | '3d'>('2d');

  const activeNode =
    previewNodes.find((n) => n.id === activeId) ?? previewNodes[2];

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#060913] dark:text-slate-100 transition-colors">
      {/* Subtle atmospheric background glows */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 right-[-8%] h-[520px] w-[720px] rounded-full bg-emerald-400/15 dark:bg-emerald-500/10 blur-[130px]" />
        <div className="absolute top-[10%] left-[28%] h-[420px] w-[520px] rounded-full bg-cyan-400/15 dark:bg-cyan-500/10 blur-[140px]" />
        <div className="absolute -bottom-36 left-[-8%] h-[420px] w-[560px] rounded-full bg-emerald-500/10 blur-[130px]" />
        <div className="absolute -bottom-36 right-[-8%] h-[420px] w-[560px] rounded-full bg-violet-500/10 blur-[140px]" />
      </div>

      <AppHeader />

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative border-b border-slate-200/80 dark:border-white/10">
          <div className="container py-12 md:py-16">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              {/* Left Column */}
              <div className="space-y-6 lg:col-span-5">
                <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-slate-200 bg-white/90 px-3.5 py-1.5 text-xs text-slate-700 shadow-sm dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:backdrop-blur-md">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap
                      className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={2}
                    />
                    AI-Powered
                  </span>
                  <span className="text-slate-300 dark:text-white/20">|</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Star
                      className="h-3.5 w-3.5 fill-amber-400 text-amber-500 dark:text-amber-400"
                      strokeWidth={1.8}
                    />
                    Personalized
                  </span>
                  <span className="text-slate-300 dark:text-white/20">|</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Rocket
                      className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400"
                      strokeWidth={1.8}
                    />
                    Fast &amp; Interactive
                  </span>
                </div>

                <h1 className="font-headline text-4xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-5xl leading-[1.08]">
                  Map what depends on what{' '}
                  <span className="relative inline-block italic text-emerald-600 dark:text-emerald-400">
                    before
                    <svg
                      viewBox="0 0 140 16"
                      fill="none"
                      className="absolute -bottom-1.5 left-0 h-3 w-full"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 12C38 3 96 2 137 9"
                        stroke="#10B981"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>{' '}
                  you study it
                </h1>

                <p className="max-w-lg text-[15px] leading-7 text-slate-600 dark:text-slate-300">
                  Turn any subject or syllabus PDF into an interactive knowledge
                  graph with prerequisite links, document Q&amp;A, and guided
                  study paths.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    asChild
                    size="lg"
                    className="h-12 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 px-6 text-[14px] font-semibold text-white shadow-md transition-all hover:from-emerald-400 hover:to-sky-400 dark:from-emerald-400 dark:via-teal-400 dark:to-sky-400 dark:text-slate-950 dark:shadow-[0_0_32px_rgba(52,211,153,0.3)]"
                  >
                    <Link href="/generate">
                      <Sparkles className="mr-2 h-4 w-4" strokeWidth={2} />
                      Start Creating Graph
                      <ArrowRight className="ml-2 h-4 w-4" strokeWidth={2} />
                    </Link>
                  </Button>

                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="h-12 rounded-xl border-slate-300 bg-white px-5 text-[14px] font-medium text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:backdrop-blur-md dark:hover:bg-white/[0.09]"
                  >
                    <Link href="/documents">
                      <Play className="mr-2 h-3.5 w-3.5 fill-current" />
                      Upload PDF or Slides
                    </Link>
                  </Button>
                </div>

                <div className="space-y-2.5 pt-2">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Popular Topics:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {popularTopics.map((topic) => {
                      const Icon = topic.icon;
                      return (
                        <Link
                          key={topic.label}
                          href={`/mindmap?topic=${encodeURIComponent(topic.label)}`}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-sm transition-all hover:border-cyan-500/40 hover:bg-slate-50 dark:border-white/10 dark:bg-[#0C1425]/90 dark:text-slate-200 dark:hover:border-cyan-400/40 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Icon
                            className={cn('h-3.5 w-3.5', topic.iconColor)}
                            strokeWidth={1.8}
                          />
                          <span>{topic.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column — Interactive Graph Preview */}
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-2xl border border-cyan-500/25 bg-white/95 shadow-xl dark:border-cyan-400/25 dark:bg-[#091020]/90 dark:shadow-[0_0_60px_rgba(34,211,238,0.12)] backdrop-blur-xl">
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                    <div className="flex items-center gap-2.5">
                      <Network
                        className="h-4 w-4 text-cyan-600 dark:text-cyan-400"
                        strokeWidth={1.8}
                      />
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        Graph Preview{' '}
                        <span className="text-slate-400 dark:text-slate-500">
                          ·
                        </span>{' '}
                        <span className="text-slate-600 dark:text-slate-300">
                          Algorithms
                        </span>
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-[#060B16]">
                      <button
                        type="button"
                        onClick={() => setPreviewMode('2d')}
                        className={cn(
                          'rounded-full px-3 py-1 text-xs font-medium transition-all',
                          previewMode === '2d'
                            ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/40 dark:text-emerald-300 dark:shadow-[0_0_16px_rgba(52,211,153,0.2)]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        )}
                      >
                        2D View
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('3d')}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all',
                          previewMode === '3d'
                            ? 'border border-cyan-500/35 bg-cyan-500/15 text-cyan-700 dark:border-cyan-400/40 dark:text-cyan-200 dark:shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        )}
                      >
                        <span>3D View</span>
                        <Box className="h-3 w-3" strokeWidth={1.8} />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Graph Viewport */}
                  <div className="relative h-[300px] w-full overflow-hidden bg-slate-100/70 dark:bg-[#060B17]">
                    {/* Blueprint grid */}
                    <div
                      className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-30"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(14,165,233,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,165,233,0.14) 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                      }}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_54%_48%,rgba(14,165,233,0.12),transparent_58%)]" />

                    <div
                      className={cn(
                        'relative h-full w-full transition-transform duration-500',
                        previewMode === '3d' &&
                          '[transform:perspective(900px)_rotateX(14deg)_rotateY(-8deg)_scale(0.96)]'
                      )}
                    >
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                      >
                        {previewEdges.map((edge) => {
                          const fromNode = previewNodes.find(
                            (n) => n.id === edge.from
                          )!;
                          const toNode = previewNodes.find(
                            (n) => n.id === edge.to
                          )!;
                          const x1 =
                            previewMode === '3d' ? fromNode.x3d : fromNode.x;
                          const y1 =
                            previewMode === '3d' ? fromNode.y3d : fromNode.y;
                          const x2 = previewMode === '3d' ? toNode.x3d : toNode.x;
                          const y2 = previewMode === '3d' ? toNode.y3d : toNode.y;
                          const isRelated =
                            edge.from === activeId || edge.to === activeId;

                          return (
                            <g key={`${edge.from}-${edge.to}`}>
                              <line
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke={edge.color}
                                strokeWidth={isRelated ? 0.65 : 0.45}
                                strokeOpacity={isRelated ? 0.9 : 0.45}
                                strokeDasharray={
                                  edge.dashed ? '1.6 1.4' : undefined
                                }
                              />
                              <circle
                                cx={(x1 + x2) / 2}
                                cy={(y1 + y2) / 2}
                                r={isRelated ? 0.9 : 0.6}
                                fill={edge.color}
                                fillOpacity={isRelated ? 0.95 : 0.55}
                              />
                            </g>
                          );
                        })}
                      </svg>

                      {previewNodes.map((node) => {
                        const isActive = node.id === activeId;
                        const nx = previewMode === '3d' ? node.x3d : node.x;
                        const ny = previewMode === '3d' ? node.y3d : node.y;

                        const toneClasses: Record<PreviewNode['tone'], string> = {
                          emerald: isActive
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-md dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-white dark:shadow-[0_0_24px_rgba(52,211,153,0.35)]'
                            : 'border-emerald-500/35 bg-white text-slate-800 hover:border-emerald-500/70 dark:border-emerald-400/35 dark:bg-[#0A1624]/95 dark:text-slate-100 dark:hover:border-emerald-400/70',
                          cyan: isActive
                            ? 'border-cyan-500 bg-cyan-50 text-cyan-950 shadow-md dark:border-cyan-400 dark:bg-cyan-500/25 dark:text-white dark:shadow-[0_0_28px_rgba(34,211,238,0.45)]'
                            : 'border-cyan-500/40 bg-white text-slate-800 hover:border-cyan-500/75 dark:border-cyan-400/40 dark:bg-[#0A162B]/95 dark:text-slate-100 dark:hover:border-cyan-400/75',
                          blue: isActive
                            ? 'border-sky-500 bg-sky-50 text-sky-950 shadow-md dark:border-sky-400 dark:bg-sky-500/20 dark:text-white dark:shadow-[0_0_24px_rgba(56,189,248,0.35)]'
                            : 'border-sky-500/35 bg-white text-slate-800 hover:border-sky-500/70 dark:border-sky-400/35 dark:bg-[#0A1428]/95 dark:text-slate-100 dark:hover:border-sky-400/70',
                          violet: isActive
                            ? 'border-violet-500 bg-violet-50 text-violet-950 shadow-md dark:border-violet-400 dark:bg-violet-500/20 dark:text-white dark:shadow-[0_0_24px_rgba(167,139,250,0.35)]'
                            : 'border-violet-500/35 bg-white text-slate-800 hover:border-violet-500/70 dark:border-violet-400/35 dark:bg-[#12122A]/95 dark:text-slate-100 dark:hover:border-violet-400/70',
                        };

                        const iconBgClasses: Record<PreviewNode['tone'], string> = {
                          emerald:
                            'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
                          cyan: 'bg-cyan-500/15 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300',
                          blue: 'bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
                          violet:
                            'bg-violet-500/15 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
                        };

                        return (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => setActiveId(node.id)}
                            style={{ left: `${nx}%`, top: `${ny}%` }}
                            className={cn(
                              'absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border px-3 py-2 backdrop-blur-md transition-all duration-300',
                              toneClasses[node.tone]
                            )}
                          >
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <span
                                className={cn(
                                  'flex h-6 w-6 items-center justify-center rounded-lg',
                                  iconBgClasses[node.tone]
                                )}
                              >
                                <NodeIcon kind={node.icon} className="h-3.5 w-3.5" />
                              </span>
                              <span className="text-xs font-medium">
                                {node.label}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Node Details Strip */}
                  <div className="grid grid-cols-1 gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-white/10 dark:bg-[#080F1E] sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-8 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                          <Info className="h-3.5 w-3.5" strokeWidth={2} />
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Node:
                        </span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {activeNode.label}
                        </span>
                      </div>
                      <p className="pl-7 text-xs leading-5 text-slate-600 dark:text-slate-300">
                        {activeNode.summary}
                      </p>
                    </div>

                    <div className="sm:col-span-4 space-y-1.5 sm:border-l sm:border-slate-200 dark:sm:border-white/10 sm:pl-4">
                      <div className="flex items-center gap-2 text-xs">
                        <Clock
                          className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400"
                          strokeWidth={1.8}
                        />
                        <span className="text-slate-500 dark:text-slate-400">
                          Prerequisite:
                        </span>
                        <span className="font-medium text-slate-900 dark:text-white truncate">
                          {activeNode.prerequisite}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <BarChart2
                          className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                          strokeWidth={2}
                        />
                        <span className="text-slate-500 dark:text-slate-400">
                          Difficulty:
                        </span>
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">
                          {activeNode.difficulty}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Workspaces Section */}
        <section className="container py-12 md:py-16">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/15 text-emerald-600 dark:border-emerald-400/25 dark:text-emerald-400">
                <Layers className="h-4 w-4" strokeWidth={1.8} />
              </div>
              <div>
                <h2 className="font-headline text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                  Three workspaces built around retention
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Every generated map connects related concepts, your study content, and practical assessments.
                </p>
              </div>
            </div>

            <Button
              asChild
              variant="outline"
              className="w-fit rounded-full border-emerald-500/35 bg-emerald-500/10 text-xs font-medium text-emerald-700 hover:bg-emerald-500/20 dark:border-emerald-400/30 dark:text-emerald-300 dark:hover:text-emerald-200"
            >
              <Link href="/generate">
                Explore All Features
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Card 1: Interactive 2D & 3D Knowledge Graph */}
            <Link
              href="/generate"
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-50 via-white to-teal-50/60 p-6 shadow-sm transition-all duration-300 hover:border-emerald-500/60 hover:shadow-md dark:border-emerald-400/30 dark:from-emerald-500/15 dark:via-[#0B1422] dark:to-[#080E1B] dark:hover:border-emerald-400/60 dark:hover:shadow-[0_0_36px_rgba(52,211,153,0.16)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/35 dark:text-emerald-300">
                    <Box className="h-5 w-5" strokeWidth={1.7} />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
                    <Crown className="h-3 w-3" strokeWidth={1.8} />
                    3D Ready
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="font-headline text-lg font-semibold text-slate-900 dark:text-white">
                    Interactive 2D &amp; 3D Knowledge Graph
                  </h3>
                  <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                    Visualize concepts in an interactive node graph, explore 3D
                    relationships, and click any node to inspect dependencies
                    and related topics.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between gap-3">
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    Interactive 2D &amp; 3D graph
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    Zoom &amp; explore
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    Rich metadata
                  </li>
                </ul>

                <div className="relative flex items-end gap-2">
                  <svg
                    viewBox="0 0 88 88"
                    fill="none"
                    className="h-20 w-20 shrink-0 opacity-90"
                    aria-hidden="true"
                  >
                    <path
                      d="M44 16L68 30V58L44 72L20 58V30L44 16Z"
                      fill="rgba(16,185,129,0.22)"
                      stroke="#10B981"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M44 16V44M44 44L68 30M44 44L20 30M44 44V72"
                      stroke="#34D399"
                      strokeWidth="1.2"
                      strokeOpacity="0.85"
                    />
                    <circle cx="44" cy="16" r="3" fill="#10B981" />
                    <circle cx="68" cy="30" r="2.5" fill="#0EA5E9" />
                    <circle cx="20" cy="30" r="2.5" fill="#0EA5E9" />
                    <circle cx="44" cy="72" r="2.5" fill="#10B981" />
                  </svg>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors group-hover:border-emerald-500/50 group-hover:bg-emerald-500/15 group-hover:text-emerald-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:group-hover:border-emerald-400/50 dark:group-hover:bg-emerald-500/20 dark:group-hover:text-white">
                    <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                </div>
              </div>
            </Link>

            {/* Card 2: Learn From Your Documents */}
            <Link
              href="/documents"
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-50 via-white to-blue-50/60 p-6 shadow-sm transition-all duration-300 hover:border-sky-500/60 hover:shadow-md dark:border-sky-400/30 dark:from-sky-500/15 dark:via-[#0B1426] dark:to-[#080E1B] dark:hover:border-sky-400/60 dark:hover:shadow-[0_0_36px_rgba(56,189,248,0.16)]"
            >
              <div className="space-y-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-700 dark:border-sky-400/35 dark:text-sky-300">
                  <FileText className="h-5 w-5" strokeWidth={1.7} />
                </div>

                <div className="space-y-2">
                  <h3 className="font-headline text-lg font-semibold text-slate-900 dark:text-white">
                    Learn From Your Documents
                  </h3>
                  <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                    Upload PDFs, slides or notes, and get structured summaries,
                    key concepts, and prerequisite maps instantly.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between gap-3">
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    PDF / PPTX / Markdown support
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    Smart summarization
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    Generate study paths
                  </li>
                </ul>

                <div className="relative flex items-end gap-2">
                  <svg
                    viewBox="0 0 88 88"
                    fill="none"
                    className="h-20 w-20 shrink-0"
                    aria-hidden="true"
                  >
                    <rect
                      x="18"
                      y="12"
                      width="42"
                      height="56"
                      rx="6"
                      fill="#1E293B"
                      stroke="#475569"
                      strokeWidth="1.2"
                      transform="rotate(-8 18 12)"
                    />
                    <rect
                      x="26"
                      y="18"
                      width="46"
                      height="58"
                      rx="6"
                      fill="#E2E8F0"
                      stroke="#CBD5E1"
                      strokeWidth="1"
                    />
                    <rect x="33" y="28" width="28" height="3.5" rx="1.75" fill="#94A3B8" />
                    <rect x="33" y="36" width="32" height="3.5" rx="1.75" fill="#CBD5E1" />
                    <rect x="33" y="44" width="24" height="3.5" rx="1.75" fill="#CBD5E1" />
                    <rect x="38" y="54" width="26" height="14" rx="3" fill="#EF4444" />
                    <text
                      x="51"
                      y="64"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      PDF
                    </text>
                  </svg>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors group-hover:border-sky-500/50 group-hover:bg-sky-500/15 group-hover:text-sky-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:group-hover:border-sky-400/50 dark:group-hover:bg-sky-500/20 dark:group-hover:text-white">
                    <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                </div>
              </div>
            </Link>

            {/* Card 3: AI Quiz & Automatic Evaluation */}
            <Link
              href="/mindmap?topic=Data%20Structures%20%26%20Algorithms"
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-50 via-white to-purple-50/60 p-6 shadow-sm transition-all duration-300 hover:border-violet-500/60 hover:shadow-md dark:border-violet-400/30 dark:from-violet-500/18 dark:via-[#141028] dark:to-[#080E1B] dark:hover:border-violet-400/60 dark:hover:shadow-[0_0_36px_rgba(167,139,250,0.18)]"
            >
              <div className="space-y-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-700 dark:border-violet-400/35 dark:text-violet-300">
                  <Bot className="h-5 w-5" strokeWidth={1.7} />
                </div>

                <div className="space-y-2">
                  <h3 className="font-headline text-lg font-semibold text-slate-900 dark:text-white">
                    AI Quiz &amp; Automatic Evaluation
                  </h3>
                  <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                    Create quizzes from your study material and get instant
                    feedback with detailed explanations.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between gap-3">
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    MCQs &amp; subjective questions
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    Auto evaluation
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    Track your progress
                  </li>
                </ul>

                <div className="relative flex items-end gap-2">
                  <svg
                    viewBox="0 0 88 88"
                    fill="none"
                    className="h-20 w-20 shrink-0"
                    aria-hidden="true"
                  >
                    <line x1="46" y1="10" x2="46" y2="18" stroke="#8B5CF6" strokeWidth="2" />
                    <circle cx="46" cy="9" r="3" fill="#38BDF8" />
                    <rect x="28" y="18" width="36" height="26" rx="10" fill="#DDD6FE" />
                    <rect x="33" y="23" width="26" height="16" rx="6" fill="#1E1B4B" />
                    <circle cx="41" cy="31" r="2.8" fill="#38BDF8" />
                    <circle cx="51" cy="31" r="2.8" fill="#38BDF8" />
                    <rect x="30" y="47" width="32" height="24" rx="8" fill="#C4B5FD" />
                    <rect x="44" y="42" width="28" height="32" rx="4" fill="#1D4ED8" stroke="#60A5FA" strokeWidth="1.2" />
                    <path d="M49 52L52 55L57 49" stroke="#34D399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="60" y="51" width="8" height="2.5" rx="1.2" fill="#BFDBFE" />
                    <path d="M49 62L52 65L57 59" stroke="#34D399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="60" y="61" width="8" height="2.5" rx="1.2" fill="#BFDBFE" />
                  </svg>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors group-hover:border-violet-500/50 group-hover:bg-violet-500/15 group-hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:group-hover:border-violet-400/50 dark:group-hover:bg-violet-500/20 dark:group-hover:text-white">
                    <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                </div>
              </div>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
