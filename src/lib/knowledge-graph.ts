import type { LearningPath } from '@/ai/schemas/mind-map';

export type KnowledgeNodeKind = 'topic' | 'module' | 'concept';

export type KnowledgeNode = {
  id: string;
  label: string;
  kind: KnowledgeNodeKind;
  stepIndex: number;
  stepId?: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  description: string;
  completed: boolean;
  prerequisites: string[];
  dependents: string[];
  x: number;
  y: number;
  x3: number;
  y3: number;
  z3: number;
};

export type KnowledgeEdgeKind = 'prerequisite' | 'contains' | 'related';

export type KnowledgeEdge = {
  id: string;
  source: string;
  target: string;
  kind: KnowledgeEdgeKind;
  label: string;
};

export type KnowledgeGraphData = {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
}

/**
 * Converts a LearningPath into a connected 2D + 3D Knowledge Graph with
 * validated prerequisite DAG edges and cross-concept connections.
 */
export function buildKnowledgeGraph(
  path: LearningPath,
  completedStepIds: Set<string>
): KnowledgeGraphData {
  const nodes: KnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];
  const edgeSet = new Set<string>();

  const addEdge = (
    source: string,
    target: string,
    kind: KnowledgeEdgeKind,
    label: string
  ) => {
    if (!source || !target || source === target) return;
    const key = `${source}->${target}:${kind}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    edges.push({
      id: key,
      source,
      target,
      kind,
      label,
    });
  };

  const steps = path.steps || [];
  const rootId = 'node-root';

  nodes.push({
    id: rootId,
    label: path.topic,
    kind: 'topic',
    stepIndex: -1,
    level: 'beginner',
    description: `Core subject overview for ${path.topic}. Explore connected modules, prerequisites, and concepts.`,
    completed: steps.length > 0 && steps.every((s, idx) => completedStepIds.has(s.stepId || `step-${idx + 1}`)),
    prerequisites: [],
    dependents: [],
    x: 110,
    y: 300,
    x3: -220,
    y3: 0,
    z3: 0,
  });

  const stepIds = steps.map((s, idx) => s.stepId || `step-${idx + 1}`);
  const stepIndexById = new Map<string, number>();
  stepIds.forEach((id, idx) => stepIndexById.set(id, idx));

  // Compute topological depth for each step so prerequisites sit to the left / behind dependents
  const depths: number[] = steps.map((_, idx) => idx + 1);
  steps.forEach((step, idx) => {
    const validPrereqs = (step.prerequisiteStepIds ?? []).filter((pid) => {
      const pIdx = stepIndexById.get(pid);
      return pIdx !== undefined && pIdx < idx;
    });

    if (validPrereqs.length === 0) {
      depths[idx] = idx === 0 ? 1 : Math.max(1, depths[idx - 1] + 1);
    } else {
      depths[idx] =
        Math.max(...validPrereqs.map((pid) => depths[stepIndexById.get(pid)!])) +
        1;
    }
  });

  // Group steps by depth column for clean 2D/3D spacing
  const byDepth = new Map<number, number[]>();
  depths.forEach((d, idx) => {
    const arr = byDepth.get(d) ?? [];
    arr.push(idx);
    byDepth.set(d, arr);
  });

  const maxDepth = Math.max(1, ...depths);
  const conceptNodeByName = new Map<string, string>();

  steps.forEach((step, idx) => {
    const stepId = stepIds[idx];
    const moduleId = `module-${stepId}`;
    const depth = depths[idx];
    const siblings = byDepth.get(depth) ?? [idx];
    const siblingPos = siblings.indexOf(idx);
    const siblingCount = siblings.length;

    const x = 180 + depth * 210;
    const yOffset =
      siblingCount === 1
        ? (idx % 2 === 0 ? -40 : 40)
        : (siblingPos - (siblingCount - 1) / 2) * 190;
    const y = 300 + yOffset;

    // 3D layout: sweep along X with gentle helix/arc in Y and Z
    const normalizedDepth = depth / Math.max(1, maxDepth);
    const angle = idx * 0.85;
    const x3 = (normalizedDepth - 0.5) * 380;
    const y3 =
      siblingCount > 1
        ? (siblingPos - (siblingCount - 1) / 2) * 110
        : Math.sin(angle) * 55;
    const z3 = Math.cos(angle) * 75;

    const level =
      step.level ||
      (idx < 2 ? 'beginner' : idx < 4 ? 'intermediate' : 'advanced');

    nodes.push({
      id: moduleId,
      label: step.title,
      kind: 'module',
      stepIndex: idx,
      stepId,
      level,
      description: step.description,
      completed: completedStepIds.has(stepId),
      prerequisites: [],
      dependents: [],
      x,
      y,
      x3,
      y3,
      z3,
    });

    // Connect prerequisite steps
    const validPrereqs = (step.prerequisiteStepIds ?? []).filter((pid) => {
      const pIdx = stepIndexById.get(pid);
      return pIdx !== undefined && pIdx < idx;
    });

    if (validPrereqs.length === 0) {
      if (idx === 0) {
        addEdge(rootId, moduleId, 'prerequisite', 'starts');
      } else {
        addEdge(`module-${stepIds[idx - 1]}`, moduleId, 'prerequisite', 'prerequisite');
      }
    } else {
      validPrereqs.forEach((pid) => {
        addEdge(`module-${pid}`, moduleId, 'prerequisite', 'prerequisite');
      });
    }

    // Attach concept nodes around this module
    const concepts = step.keyConcepts ?? [];
    concepts.forEach((concept, cIdx) => {
      const conceptId = `concept-${stepId}-${cIdx}-${slugify(concept)}`;
      const spread = concepts.length > 1 ? cIdx / (concepts.length - 1) - 0.5 : 0;
      const cx = x + (cIdx % 2 === 0 ? -36 : 44);
      const cy = y + (idx % 2 === 0 ? -125 : 125) + spread * 46;

      // 3D satellite arc around module node
      const orbitAngle = (cIdx / Math.max(1, concepts.length)) * Math.PI * 1.4 - 0.7;
      const radius3D = 78;
      const cx3 = x3 + Math.cos(orbitAngle) * 26;
      const cy3 = y3 + Math.sin(orbitAngle) * radius3D + (idx % 2 === 0 ? 45 : -45);
      const cz3 = z3 + Math.cos(orbitAngle + idx) * radius3D;

      nodes.push({
        id: conceptId,
        label: concept,
        kind: 'concept',
        stepIndex: idx,
        stepId,
        level,
        description: `Key concept in "${step.title}": ${concept}`,
        completed: completedStepIds.has(stepId),
        prerequisites: [],
        dependents: [],
        x: cx,
        y: cy,
        x3: cx3,
        y3: cy3,
        z3: cz3,
      });

      conceptNodeByName.set(concept.toLowerCase().trim(), conceptId);
      addEdge(moduleId, conceptId, 'contains', 'covers');
    });
  });

  // Add AI cross-concept links where both concepts match
  const conceptEntries = Array.from(conceptNodeByName.entries());
  const findConceptId = (name: string): string | undefined => {
    const needle = name.toLowerCase().trim();
    if (!needle) return undefined;
    const exact = conceptNodeByName.get(needle);
    if (exact) return exact;
    const partial = conceptEntries.find(
      ([key]) => key.includes(needle) || needle.includes(key)
    );
    return partial?.[1];
  };

  (path.crossLinks ?? []).forEach((link) => {
    const fromId = findConceptId(link.fromConcept);
    const toId = findConceptId(link.toConcept);
    if (fromId && toId && fromId !== toId) {
      addEdge(fromId, toId, 'related', link.relationship || 'connects to');
    }
  });

  // Populate prerequisites and dependents adjacency arrays on every node
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  edges.forEach((edge) => {
    const src = nodeMap.get(edge.source);
    const tgt = nodeMap.get(edge.target);
    if (!src || !tgt) return;
    if (!src.dependents.includes(tgt.id)) {
      src.dependents.push(tgt.id);
    }
    if (!tgt.prerequisites.includes(src.id)) {
      tgt.prerequisites.push(src.id);
    }
  });

  return { nodes, edges };
}
