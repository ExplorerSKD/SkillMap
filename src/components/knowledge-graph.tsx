'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  Info,
  Maximize2,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { LearningPath } from '@/ai/schemas/mind-map';
import { provideBriefExplanation } from '@/ai/flows/provide-brief-explanations';
import { useTheme } from '@/context/theme-context';
import {
  buildKnowledgeGraph,
  type KnowledgeEdge,
  type KnowledgeNode,
} from '@/lib/knowledge-graph';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type KnowledgeGraphProps = {
  data: LearningPath;
  completedStepIds: Set<string>;
  onSelectStepQuiz: (stepIndex: number) => void;
};

type ViewMode = '3d' | '2d';
type EdgeFilter = 'all' | 'prerequisite';

const NODE_COLORS_DARK = {
  topic: '#EEF0F6',
  module: '#4C8BF5',
  concept: '#E29D48',
  completed: '#3EB884',
};

const NODE_COLORS_LIGHT = {
  topic: '#0F172A',
  module: '#2563EB',
  concept: '#D97706',
  completed: '#16A34A',
};

function getNodeColor(node: KnowledgeNode, isDark: boolean): string {
  const palette = isDark ? NODE_COLORS_DARK : NODE_COLORS_LIGHT;
  if (node.completed && node.kind !== 'topic') return palette.completed;
  return palette[node.kind];
}

function KnowledgeGraph3DCanvas({
  nodes,
  edges,
  selectedId,
  hoveredId,
  matchingIds,
  autoRotate,
  resetSignal,
  onSelectNode,
  onHoverNode,
  onWebGLUnavailable,
}: {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  selectedId: string;
  hoveredId: string | null;
  matchingIds: Set<string> | null;
  autoRotate: boolean;
  resetSignal: number;
  onSelectNode: (id: string) => void;
  onHoverNode: (id: string | null) => void;
  onWebGLUnavailable: () => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const selectedRef = useRef(selectedId);
  const hoveredRef = useRef(hoveredId);
  const autoRotateRef = useRef(autoRotate);
  const matchingRef = useRef(matchingIds);

  selectedRef.current = selectedId;
  hoveredRef.current = hoveredId;
  autoRotateRef.current = autoRotate;
  matchingRef.current = matchingIds;

  const activeFocusId = hoveredId || selectedId;
  const connectedIds = useMemo(() => {
    const set = new Set<string>([activeFocusId]);
    edges.forEach((e) => {
      if (e.source === activeFocusId) set.add(e.target);
      if (e.target === activeFocusId) set.add(e.source);
    });
    return set;
  }, [activeFocusId, edges]);
  const connectedRef = useRef(connectedIds);
  connectedRef.current = connectedIds;

  useEffect(() => {
    if (resetSignal > 0 && cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 120, 440);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onWebGLUnavailable();
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 1, 2500);
    camera.position.set(0, 120, 440);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 140;
    controls.maxDistance = 950;
    controlsRef.current = controls;

    // Subtle spatial studio lighting + reference floor grid
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xeef4ff, 1.3);
    keyLight.position.set(220, 320, 260);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6b9eff, 0.55);
    rimLight.position.set(-240, -140, -180);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(
      680,
      18,
      isDark ? 0x262d3d : 0xcbd5e1,
      isDark ? 0x171b26 : 0xe2e8f0
    );
    grid.position.y = -170;
    scene.add(grid);

    // Build node meshes
    const nodeMap = new Map<string, KnowledgeNode>(nodes.map((n) => [n.id, n]));
    const meshById = new Map<string, THREE.Mesh>();
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(15, 18, 32),
      new THREE.MeshBasicMaterial({
        color: isDark ? 0xeef0f6 : 0x0f172a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    scene.add(ringMesh);

    const interactables: THREE.Object3D[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    nodes.forEach((node) => {
      const radius =
        node.kind === 'topic' ? 14 : node.kind === 'module' ? 10.5 : 6.2;
      const geo =
        node.kind === 'topic'
          ? new THREE.OctahedronGeometry(radius, 1)
          : new THREE.SphereGeometry(radius, 24, 24);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(getNodeColor(node, isDark)),
        roughness: 0.35,
        metalness: 0.15,
        transparent: true,
        opacity: 1,
      });
      geometries.push(geo);
      materials.push(mat);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(node.x3, node.y3, node.z3);
      mesh.userData = { nodeId: node.id };
      scene.add(mesh);
      meshById.set(node.id, mesh);
      interactables.push(mesh);
    });

    // Build edges and directional prerequisite arrowheads
    const edgeVisuals: Array<{
      edge: KnowledgeEdge;
      line: THREE.Line;
      lineMat: THREE.LineBasicMaterial;
      cone?: THREE.Mesh;
      coneMat?: THREE.MeshBasicMaterial;
    }> = [];

    const coneGeo = new THREE.ConeGeometry(3.2, 9, 12);
    geometries.push(coneGeo);

    edges.forEach((edge) => {
      const src = nodeMap.get(edge.source);
      const tgt = nodeMap.get(edge.target);
      if (!src || !tgt) return;

      const p1 = new THREE.Vector3(src.x3, src.y3, src.z3);
      const p2 = new THREE.Vector3(tgt.x3, tgt.y3, tgt.z3);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const baseColor =
        edge.kind === 'prerequisite'
          ? 0x4c8bf5
          : edge.kind === 'related'
          ? 0xe29d48
          : 0x3b445b;

      const lineMat = new THREE.LineBasicMaterial({
        color: baseColor,
        transparent: true,
        opacity: edge.kind === 'contains' ? 0.38 : 0.65,
      });
      geometries.push(lineGeo);
      materials.push(lineMat);

      const line = new THREE.Line(lineGeo, lineMat);
      scene.add(line);

      let cone: THREE.Mesh | undefined;
      let coneMat: THREE.MeshBasicMaterial | undefined;
      if (edge.kind === 'prerequisite' || edge.kind === 'related') {
        const dir = new THREE.Vector3().subVectors(p2, p1).normalize();
        const targetRadius = tgt.kind === 'module' ? 12 : 8;
        const tipPos = new THREE.Vector3()
          .copy(p2)
          .addScaledVector(dir, -(targetRadius + 4));

        coneMat = new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.85,
        });
        materials.push(coneMat);
        cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.copy(tipPos);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        scene.add(cone);
      }

      edgeVisuals.push({ edge, line, lineMat, cone, coneMat });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getHitNodeId = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.nodeId as string) || null;
      }
      return null;
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(
        ev.clientX - pointerDownPos.x,
        ev.clientY - pointerDownPos.y
      );
      if (dist < 6) {
        const hit = getHitNodeId(ev.clientX, ev.clientY);
        if (hit) onSelectNode(hit);
      }
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const hit = getHitNodeId(ev.clientX, ev.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      if (hit !== hoveredRef.current) {
        onHoverNode(hit);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const projVec = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotateRef.current;
      controls.autoRotateSpeed = 0.65;
      controls.update();

      const selId = selectedRef.current;
      const focusId = hoveredRef.current || selId;
      const conn = connectedRef.current;
      const matchSet = matchingRef.current;

      // Update selection halo ring to face camera
      const selMesh = meshById.get(selId);
      if (selMesh) {
        ringMesh.visible = true;
        ringMesh.position.copy(selMesh.position);
        ringMesh.quaternion.copy(camera.quaternion);
      } else {
        ringMesh.visible = false;
      }

      // Highlight nodes and project labels
      const cw = container.clientWidth || 800;
      const ch = container.clientHeight || 520;

      nodes.forEach((node) => {
        const mesh = meshById.get(node.id);
        if (!mesh) return;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const isMatched = !matchSet || matchSet.has(node.id);
        const isConnected = conn.has(node.id);
        const isFocus = node.id === focusId;

        const targetScale = isFocus ? 1.25 : isConnected ? 1.08 : 0.94;
        mesh.scale.setScalar(targetScale);
        mat.opacity = !isMatched ? 0.2 : isConnected ? 1 : 0.45;

        const labelEl = labelRefs.current[node.id];
        if (labelEl) {
          projVec.set(node.x3, node.y3 + (node.kind === 'concept' ? 11 : 16), node.z3);
          projVec.project(camera);

          if (projVec.z > 1 || projVec.z < -1) {
            labelEl.style.opacity = '0';
            labelEl.style.pointerEvents = 'none';
          } else {
            const sx = (projVec.x * 0.5 + 0.5) * cw;
            const sy = (-projVec.y * 0.5 + 0.5) * ch;
            const outside =
              sx < -60 || sx > cw + 60 || sy < -30 || sy > ch + 30;
            labelEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
            labelEl.style.opacity = outside
              ? '0'
              : !isMatched
              ? '0.2'
              : isFocus || isConnected || node.kind !== 'concept'
              ? '1'
              : '0.68';
            labelEl.style.pointerEvents = outside ? 'none' : 'auto';
          }
        }
      });

      edgeVisuals.forEach(({ edge, lineMat, coneMat }) => {
        const isRel =
          edge.source === focusId || edge.target === focusId;
        lineMat.opacity = isRel ? 0.95 : 0.22;
        if (coneMat) {
          coneMat.opacity = isRel ? 0.95 : 0.3;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [nodes, edges, isDark, onSelectNode, onHoverNode, onWebGLUnavailable]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-slate-100/80 dark:bg-[#090B10] select-none transition-colors"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {nodes.map((node) => {
          const isSelected = node.id === selectedId;
          return (
            <button
              key={node.id}
              ref={(el) => {
                labelRefs.current[node.id] = el;
              }}
              type="button"
              onClick={() => onSelectNode(node.id)}
              onMouseEnter={() => onHoverNode(node.id)}
              onMouseLeave={() => onHoverNode(null)}
              className={cn(
                'absolute left-0 top-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
                isSelected
                  ? 'border-primary bg-secondary text-foreground z-20'
                  : node.kind === 'module' || node.kind === 'topic'
                  ? 'border-border bg-card/90 text-foreground z-10 hover:border-foreground/40'
                  : 'border-border/70 bg-background/85 text-muted-foreground z-0 hover:text-foreground'
              )}
            >
              {node.kind === 'module' && (
                <span className="mr-1.5 font-mono text-[10px] text-primary tabular-nums">
                  {String(node.stepIndex + 1).padStart(2, '0')}
                </span>
              )}
              {node.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function KnowledgeGraph2DCanvas({
  nodes,
  edges,
  selectedId,
  hoveredId,
  matchingIds,
  resetSignal,
  onSelectNode,
  onHoverNode,
}: {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  selectedId: string;
  hoveredId: string | null;
  matchingIds: Set<string> | null;
  resetSignal: number;
  onSelectNode: (id: string) => void;
  onHoverNode: (id: string | null) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [positions, setPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});
  const [pan, setPan] = useState({ x: 40, y: 30 });
  const [zoom, setZoom] = useState(0.85);
  const [dragState, setDragState] = useState<
    | { type: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { type: 'node'; nodeId: string; startX: number; startY: number; origX: number; origY: number; moved: boolean }
    | null
  >(null);

  useEffect(() => {
    const initial: Record<string, { x: number; y: number }> = {};
    nodes.forEach((n) => {
      initial[n.id] = { x: n.x, y: n.y };
    });
    setPositions(initial);
  }, [nodes]);

  useEffect(() => {
    if (resetSignal > 0) {
      setPan({ x: 40, y: 30 });
      setZoom(0.85);
    }
  }, [resetSignal]);

  const activeFocusId = hoveredId || selectedId;

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((z) => Math.min(2.2, Math.max(0.35, Number((z * factor).toFixed(2)))));
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState) return;
    if (dragState.type === 'pan') {
      setPan({
        x: dragState.origPanX + (e.clientX - dragState.startX),
        y: dragState.origPanY + (e.clientY - dragState.startY),
      });
    } else if (dragState.type === 'node') {
      const dx = (e.clientX - dragState.startX) / zoom;
      const dy = (e.clientY - dragState.startY) / zoom;
      const moved = dragState.moved || Math.hypot(dx, dy) > 3;
      if (moved && !dragState.moved) {
        setDragState({ ...dragState, moved: true });
      }
      setPositions((prev) => ({
        ...prev,
        [dragState.nodeId]: {
          x: dragState.origX + dx,
          y: dragState.origY + dy,
        },
      }));
    }
  };

  const handlePointerUp = () => {
    if (dragState?.type === 'node' && !dragState.moved) {
      onSelectNode(dragState.nodeId);
    }
    setDragState(null);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100/80 dark:bg-[#090B10] select-none transition-colors">
      <svg
        ref={svgRef}
        onWheel={handleWheel}
        onPointerDown={(e) => {
          if (e.target === svgRef.current) {
            setDragState({
              type: 'pan',
              startX: e.clientX,
              startY: e.clientY,
              origPanX: pan.x,
              origPanY: pan.y,
            });
          }
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      >
        <defs>
          <pattern
            id="kg-grid-2d"
            width={28 * zoom}
            height={28 * zoom}
            patternUnits="userSpaceOnUse"
            x={pan.x % (28 * zoom)}
            y={pan.y % (28 * zoom)}
          >
            <circle cx="1" cy="1" r="0.8" fill={isDark ? '#1F2636' : '#CBD5E1'} />
          </pattern>
          <marker
            id="arrow-prereq"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,1 L7,4 L0,7 Z" fill="#4C8BF5" />
          </marker>
          <marker
            id="arrow-related"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,1 L7,4 L0,7 Z" fill="#E29D48" />
          </marker>
        </defs>

        <rect width="100%" height="100%" fill="url(#kg-grid-2d)" />

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {edges.map((edge) => {
            const p1 = positions[edge.source];
            const p2 = positions[edge.target];
            if (!p1 || !p2) return null;

            const isHighlighted =
              edge.source === activeFocusId || edge.target === activeFocusId;
            const dx = (p2.x - p1.x) * 0.45;
            const d = `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${
              p2.x - dx
            } ${p2.y}, ${p2.x} ${p2.y}`;

            const stroke =
              edge.kind === 'prerequisite'
                ? '#4C8BF5'
                : edge.kind === 'related'
                ? '#E29D48'
                : '#353E54';

            return (
              <g key={edge.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={isHighlighted ? 2.2 : 1.2}
                  strokeOpacity={isHighlighted ? 0.95 : 0.35}
                  strokeDasharray={edge.kind === 'contains' ? '4 4' : undefined}
                  markerEnd={
                    edge.kind === 'prerequisite'
                      ? 'url(#arrow-prereq)'
                      : edge.kind === 'related'
                      ? 'url(#arrow-related)'
                      : undefined
                  }
                />
                {isHighlighted && edge.kind !== 'contains' && (
                  <text
                    x={(p1.x + p2.x) / 2}
                    y={(p1.y + p2.y) / 2 - 6}
                    textAnchor="middle"
                    className="fill-muted-foreground font-mono text-[10px]"
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}

          {nodes.map((node) => {
            const pos = positions[node.id];
            if (!pos) return null;
            const isSelected = node.id === selectedId;
            const isConnected =
              node.id === activeFocusId ||
              node.prerequisites.includes(activeFocusId) ||
              node.dependents.includes(activeFocusId);
            const isMatched = !matchingIds || matchingIds.has(node.id);
            const color = getNodeColor(node, isDark);

            const boxW =
              node.kind === 'topic' ? 156 : node.kind === 'module' ? 168 : 138;
            const boxH = node.kind === 'concept' ? 32 : 42;

            return (
              <g
                key={node.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                opacity={!isMatched ? 0.22 : isConnected ? 1 : 0.72}
                className="cursor-pointer"
                onMouseEnter={() => onHoverNode(node.id)}
                onMouseLeave={() => onHoverNode(null)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDragState({
                    type: 'node',
                    nodeId: node.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: pos.x,
                    origY: pos.y,
                    moved: false,
                  });
                }}
              >
                <rect
                  x={-boxW / 2}
                  y={-boxH / 2}
                  width={boxW}
                  height={boxH}
                  rx={8}
                  fill={
                    isDark
                      ? isSelected
                        ? '#1C2232'
                        : '#12151E'
                      : isSelected
                      ? '#EFF6FF'
                      : '#FFFFFF'
                  }
                  stroke={
                    isSelected
                      ? '#3B82F6'
                      : isDark
                      ? '#262D3F'
                      : '#CBD5E1'
                  }
                  strokeWidth={isSelected ? 1.8 : 1}
                />
                <circle cx={-boxW / 2 + 14} cy={0} r={4} fill={color} />
                <text
                  x={-boxW / 2 + 24}
                  y={4}
                  className="fill-foreground text-[11px] font-medium"
                >
                  {node.kind === 'module'
                    ? `${String(node.stepIndex + 1).padStart(2, '0')} `
                    : ''}
                  {node.label.length > 18
                    ? `${node.label.slice(0, 17)}…`
                    : node.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-md border border-border bg-card/95 p-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
          aria-label="Zoom in"
        >
          <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.5} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
          aria-label="Zoom out"
        >
          <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.5} />
        </Button>
      </div>
    </div>
  );
}

export function KnowledgeGraph({
  data,
  completedStepIds,
  onSelectStepQuiz,
}: KnowledgeGraphProps) {
  const graph = useMemo(
    () => buildKnowledgeGraph(data, completedStepIds),
    [data, completedStepIds]
  );

  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [edgeFilter, setEdgeFilter] = useState<EdgeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    () => graph.nodes.find((n) => n.kind === 'module')?.id ?? graph.nodes[0]?.id ?? 'node-root'
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [webglBlocked, setWebglBlocked] = useState(false);

  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [loadingExplain, setLoadingExplain] = useState(false);

  useEffect(() => {
    const firstModule =
      graph.nodes.find((n) => n.kind === 'module')?.id ??
      graph.nodes[0]?.id ??
      'node-root';
    setSelectedId((prev) =>
      graph.nodes.some((n) => n.id === prev) ? prev : firstModule
    );
  }, [graph.nodes]);

  const visibleEdges = useMemo(() => {
    if (edgeFilter === 'prerequisite') {
      return graph.edges.filter((e) => e.kind === 'prerequisite');
    }
    return graph.edges;
  }, [graph.edges, edgeFilter]);

  const matchingIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      graph.nodes
        .filter(
          (n) =>
            n.label.toLowerCase().includes(q) ||
            n.description.toLowerCase().includes(q)
        )
        .map((n) => n.id)
    );
  }, [graph.nodes, searchQuery]);

  const selectedNode =
    graph.nodes.find((n) => n.id === selectedId) ?? graph.nodes[0];

  const nodeById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph.nodes]
  );

  const handleFetchExplanation = async (node: KnowledgeNode) => {
    if (explanations[node.id] || loadingExplain) return;
    setLoadingExplain(true);
    try {
      const result = await provideBriefExplanation({
        topic: `${data.topic} — ${node.label}`,
      });
      setExplanations((prev) => ({
        ...prev,
        [node.id]: result.explanation || 'No explanation returned.',
      }));
    } catch {
      setExplanations((prev) => ({
        ...prev,
        [node.id]: 'Could not fetch AI explanation right now.',
      }));
    } finally {
      setLoadingExplain(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="lg:col-span-8 flex flex-col overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                disabled={webglBlocked}
                onClick={() => setViewMode('3d')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  viewMode === '3d'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                  webglBlocked && 'opacity-40 cursor-not-allowed'
                )}
              >
                <Box className="h-3.5 w-3.5" strokeWidth={1.5} />
                3D Graph
              </button>
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  viewMode === '2d'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <GitBranch className="h-3.5 w-3.5" strokeWidth={1.5} />
                2D Graph
              </button>
            </div>

            <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                onClick={() => setEdgeFilter('all')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs transition-colors',
                  edgeFilter === 'all'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                All Links
              </button>
              <button
                type="button"
                onClick={() => setEdgeFilter('prerequisite')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs transition-colors',
                  edgeFilter === 'prerequisite'
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Prerequisites
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-44 sm:w-52">
              <Search
                className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground"
                strokeWidth={1.5}
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter nodes"
                className="h-7.5 h-8 bg-background pl-8 text-xs"
              />
            </div>

            {viewMode === '3d' && (
              <Button
                type="button"
                size="sm"
                variant={autoRotate ? 'secondary' : 'outline'}
                onClick={() => setAutoRotate((r) => !r)}
                className="h-8 px-2.5 text-xs"
              >
                Orbit
              </Button>
            )}

            <Button
              type="button"
              size="icon"
              variant="outline"
              className="h-8 w-8"
              onClick={() => setResetSignal((s) => s + 1)}
              aria-label="Reset camera"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
          </div>
        </div>

        <div className="relative h-[460px] sm:h-[520px] w-full">
          {viewMode === '3d' && !webglBlocked ? (
            <KnowledgeGraph3DCanvas
              nodes={graph.nodes}
              edges={visibleEdges}
              selectedId={selectedId}
              hoveredId={hoveredId}
              matchingIds={matchingIds}
              autoRotate={autoRotate}
              resetSignal={resetSignal}
              onSelectNode={setSelectedId}
              onHoverNode={setHoveredId}
              onWebGLUnavailable={() => {
                setWebglBlocked(true);
                setViewMode('2d');
              }}
            />
          ) : (
            <KnowledgeGraph2DCanvas
              nodes={graph.nodes}
              edges={visibleEdges}
              selectedId={selectedId}
              hoveredId={hoveredId}
              matchingIds={matchingIds}
              resetSignal={resetSignal}
              onSelectNode={setSelectedId}
              onHoverNode={setHoveredId}
            />
          )}

          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-md border border-border bg-card/90 px-3 py-1.5 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#4C8BF5]" />
              Module
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#E29D48]" />
              Concept
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#3EB884]" />
              Mastered
            </span>
            <span className="hidden sm:inline text-border">|</span>
            <span className="hidden sm:inline">
              {viewMode === '3d'
                ? 'Drag to orbit · Scroll to zoom · Click any node'
                : 'Drag nodes or background · Scroll to zoom · Click any node'}
            </span>
          </div>
        </div>
      </div>

      <aside className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-border bg-card p-5 space-y-5">
        {selectedNode ? (
          <>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="font-mono text-[11px] capitalize">
                    {selectedNode.kind === 'module'
                      ? `Step ${String(selectedNode.stepIndex + 1).padStart(2, '0')}`
                      : selectedNode.kind}
                  </Badge>
                  <Badge variant="outline" className="text-[11px] capitalize">
                    {selectedNode.level}
                  </Badge>
                </div>
                {selectedNode.completed && (
                  <span className="inline-flex items-center gap-1 text-xs text-[#3EB884]">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Mastered
                  </span>
                )}
              </div>

              <div>
                <h2 className="font-headline text-xl font-medium text-foreground">
                  {selectedNode.label}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {selectedNode.description}
                </p>
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                    Prerequisites ({selectedNode.prerequisites.length})
                  </p>
                  {selectedNode.prerequisites.length === 0 ? (
                    <p className="text-xs text-muted-foreground/80">
                      Entry point — no earlier prerequisites
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNode.prerequisites.map((pid) => {
                        const target = nodeById.get(pid);
                        if (!target) return null;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => setSelectedId(pid)}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground transition-colors hover:border-primary/60"
                          >
                            {target.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                    Connected & Unlocked ({selectedNode.dependents.length})
                  </p>
                  {selectedNode.dependents.length === 0 ? (
                    <p className="text-xs text-muted-foreground/80">
                      Terminal concept in this branch
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNode.dependents.slice(0, 6).map((did) => {
                        const target = nodeById.get(did);
                        if (!target) return null;
                        return (
                          <button
                            key={did}
                            type="button"
                            onClick={() => setSelectedId(did)}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                          >
                            <ArrowRight className="h-3 w-3 text-primary" strokeWidth={1.5} />
                            {target.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-background p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Info className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                    AI Concept Note
                  </span>
                  {!explanations[selectedNode.id] && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={loadingExplain}
                      onClick={() => handleFetchExplanation(selectedNode)}
                    >
                      {loadingExplain ? 'Loading...' : 'Explain node'}
                    </Button>
                  )}
                </div>
                {loadingExplain && !explanations[selectedNode.id] ? (
                  <div className="space-y-1.5 pt-1">
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3.5 w-4/5" />
                  </div>
                ) : explanations[selectedNode.id] ? (
                  <p className="text-xs leading-5 text-muted-foreground">
                    {explanations[selectedNode.id]}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground/80">
                    Request a concise summary of how this node fits into {data.topic}.
                  </p>
                )}
              </div>
            </div>

            {selectedNode.stepIndex >= 0 && (
              <div className="border-t border-border pt-4">
                <Button
                  type="button"
                  className="w-full justify-between"
                  onClick={() => onSelectStepQuiz(selectedNode.stepIndex)}
                >
                  <span className="flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4" strokeWidth={1.5} />
                    Take Step {String(selectedNode.stepIndex + 1).padStart(2, '0')} Quiz
                  </span>
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Button>
              </div>
            )}
          </>
        ) : null}
      </aside>
    </div>
  );
}
