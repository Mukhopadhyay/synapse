import {
  DEPENDENCY_KEYS,
  LEVEL_LABELS,
  levelRank,
  RELATION_KEYS,
  RELATIONS,
  type EdgeKind,
  type GraphEdge,
  type Level,
} from "../../src/lib/content/schema.ts";
import type { LoadedNote } from "./load-content.ts";
import type { Report } from "./report.ts";

/** How an editorial problem is reported: an error under `pnpm check:content` and CI, a warning while building for dev or a deploy. */
export type Flag = (file: string | undefined, message: string) => void;
import { hasExample } from "./word-count.ts";

/** Every distinct cycle in a set of directed edges, each as a closed path (a → b → a). */
function findCycles(edges: GraphEdge[]): string[][] {
  const next = new Map<string, string[]>();
  for (const { source, target } of edges) next.set(source, [...(next.get(source) ?? []), target]);

  const state = new Map<string, "visiting" | "done">();
  const stack: string[] = [];
  const cycles = new Map<string, string[]>();

  function visit(node: string) {
    state.set(node, "visiting");
    stack.push(node);
    for (const target of next.get(node) ?? []) {
      if (state.get(target) === "visiting") {
        const loop = stack.slice(stack.indexOf(target));
        const start = loop.indexOf([...loop].sort()[0]);
        const canonical = [...loop.slice(start), ...loop.slice(0, start)];
        cycles.set(canonical.join(">"), [...canonical, canonical[0]]);
      } else if (!state.has(target)) {
        visit(target);
      }
    }
    stack.pop();
    state.set(node, "done");
  }

  for (const node of [...next.keys()].sort()) if (!state.has(node)) visit(node);
  return [...cycles.values()];
}

const dependencyEdges = (edges: GraphEdge[]) => edges.filter((edge) => (DEPENDENCY_KEYS as EdgeKind[]).includes(edge.kind));

/** Fails on a loop in any acyclic relation, and on a loop that mixes them ("a requires b, which extends a"). */
export function checkAcyclic(edges: GraphEdge[], files: Map<string, string>, report: Report) {
  for (const kind of RELATION_KEYS.filter((key) => RELATIONS[key].acyclic)) {
    for (const cycle of findCycles(edges.filter((edge) => edge.kind === kind))) {
      report.error(
        files.get(cycle[0]),
        `${kind} goes round in a circle: ${cycle.join(" → ")}. "${kind}" links can't loop back; remove or change one of them.`,
      );
    }
  }

  const dependencies = dependencyEdges(edges);
  const kindOf = new Map(dependencies.map((edge) => [`${edge.source}>${edge.target}`, edge.kind]));
  for (const cycle of findCycles(dependencies)) {
    const steps = cycle.slice(1).map((target, index) => ({ source: cycle[index], target, kind: kindOf.get(`${cycle[index]}>${target}`)! }));
    if (new Set(steps.map((step) => step.kind)).size < 2) continue;
    const reading = steps.map((step, index) => `${index === 0 ? step.source : "which"} ${RELATIONS[step.kind as keyof typeof RELATIONS].verb} ${step.target}`);
    report.error(
      files.get(cycle[0]),
      `${reading.join(", ")}. Together these go round in a circle; "${DEPENDENCY_KEYS.join('" and "')}" links can't loop back, so remove or change one of them.`,
    );
  }
}

/** Fails when a note depends on a harder one: "Transformer is foundational, but requires Multi-head attention (intermediate)". */
export function checkLevels(notes: LoadedNote[], edges: GraphEdge[], flag: Flag) {
  const bySlug = new Map(notes.map((note) => [note.slug, note]));
  for (const { source, target, kind } of dependencyEdges(edges)) {
    const from = bySlug.get(source);
    const to = bySlug.get(target);
    const fromLevel = from?.frontmatter.level;
    const toLevel = to?.frontmatter.level;
    if (!from || !to || !fromLevel || !toLevel || levelRank(toLevel) <= levelRank(fromLevel)) continue;
    const name = (level: Level) => LEVEL_LABELS[level].toLowerCase();
    flag(
      from.file,
      `${kind}: [${target}] — "${from.frontmatter.title}" is ${name(fromLevel)}, but "${to.frontmatter.title}" is ${name(toLevel)}. A note can't need a harder one first: raise this note's level or lower that one's.`,
    );
  }
}

/** A written note (not a stub) must cite something and show something: at least one resource and one example. */
export function checkWrittenNotes(notes: LoadedNote[], stubs: Set<string>, flag: Flag) {
  for (const note of notes) {
    if (stubs.has(note.slug)) continue;
    if (note.frontmatter.resources.length === 0) {
      flag(note.file, `this note is written but lists no resources. Add at least one paper or official doc under "resources:" (a title and a url).`);
    }
    if (!hasExample(note.body)) {
      flag(note.file, "this note is written but has no example. Add one code block or formula ($$ … $$) to the body.");
    }
  }
}

/** Warns about a dependency the note already reaches another way: Transformer requires Attention, but also requires MHA → Self-attention → Attention. */
export function checkRedundant(edges: GraphEdge[], files: Map<string, string>, report: Report) {
  const dependencies = dependencyEdges(edges);
  const next = new Map<string, string[]>();
  for (const { source, target } of dependencies) next.set(source, [...(next.get(source) ?? []), target]);

  /** The shortest path from `start` to `goal` that doesn't take the direct link between them. */
  function detour(start: string, goal: string): string[] | null {
    const previous = new Map<string, string>([[start, ""]]);
    const queue = (next.get(start) ?? []).filter((id) => id !== goal);
    for (const id of queue) previous.set(id, start);
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === goal) {
        const path = [goal];
        while (path[0] !== start) path.unshift(previous.get(path[0])!);
        return path;
      }
      for (const id of next.get(current) ?? []) {
        if (previous.has(id)) continue;
        previous.set(id, current);
        queue.push(id);
      }
    }
    return null;
  }

  for (const { source, target, kind } of dependencies) {
    const path = detour(source, target);
    if (!path) continue;
    report.warn(
      files.get(source),
      `${kind}: [${target}] — already reached through ${path.slice(1).join(" → ")}, so this line repeats what the map shows. Consider removing it.`,
    );
  }
}
