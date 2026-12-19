import type { SlipboxConfig } from "../../config/slipbox.ts";
import { DEPENDENCY_KEYS, RELATION_KEYS, type RelationKey } from "../content/relations.ts";
import type { GraphData, GraphDomain } from "../content/schema.ts";
import { noteRadius } from "./node-size.ts";

/** Past this many notes the a–z list no longer fits the frame, so it holds only the slipbox notes. */
export const HERO_LIST_LIMIT = 24;

export type HeroNote = {
  id: string;
  title: string;
  /** `domain/cluster`, the key `resolvePalette` colours notes by. */
  colorKey: string;
  /** The cluster's position in the field, for `NodeDot`'s CSS tint. */
  tint: number;
  ghost: boolean;
  radius: number;
  /** The build's d3-force position. */
  x: number;
  y: number;
  /** Longest requires/extends path beneath the note; unwritten notes rank one past the deepest written one. */
  depth: number;
  /** Indexes of everything the note transitively requires or extends. */
  prerequisites: number[];
  /** "Attention ← Embeddings, Softmax ← Tokenization", for the status line and the live region. */
  chain: string;
  /** One of Fig. 1's slipbox notes: its label is placed before others'. */
  inSlipbox: boolean;
  /** Starts in the a–z list; otherwise it fades in at its position. */
  listed: boolean;
};

export type HeroEdge = { source: number; target: number; kind: RelationKey };

export type HeroGraphData = {
  domain: GraphDomain;
  /** Filed a–z by title, so an index is also the keyboard order. */
  notes: HeroNote[];
  edges: HeroEdge[];
  /** The slipbox's start note: lit in the reduced-motion still. */
  start: number;
};

const RELATION_SET = new Set<string>(RELATION_KEYS);
const DEPENDENCY_SET = new Set<string>(DEPENDENCY_KEYS);

/**
 * The landing hero's map of one field, from graph.json at build time: positions, sizes and every
 * dependency answer precomputed, so the browser runs no layout and no graph code.
 */
export function heroGraph(data: GraphData, domainId: string, slipbox: SlipboxConfig): HeroGraphData {
  const domain = data.domains.find((entry) => entry.id === domainId);
  if (!domain) throw new Error(`The landing hero graph can't be drawn: there's no field called "${domainId}".`);

  const nodes = data.nodes.filter((node) => node.domain === domainId).sort((a, b) => a.title.localeCompare(b.title));
  const index = new Map(nodes.map((node, position) => [node.id, position]));
  const edges: HeroEdge[] = data.edges
    .filter((edge) => RELATION_SET.has(edge.kind) && index.has(edge.source) && index.has(edge.target))
    .map((edge) => ({ source: index.get(edge.source)!, target: index.get(edge.target)!, kind: edge.kind as RelationKey }));

  const needs = nodes.map(() => [] as number[]);
  for (const edge of edges) if (DEPENDENCY_SET.has(edge.kind)) needs[edge.source].push(edge.target);

  const depths: number[] = [];
  const depthOf = (note: number): number => (depths[note] ??= needs[note].reduce((deepest, next) => Math.max(deepest, depthOf(next) + 1), 0));
  const deepest = nodes.reduce((max, node, note) => (node.ghost ? max : Math.max(max, depthOf(note))), 0);

  const hops = (from: number) => {
    const seen = new Set([from]);
    const rows: number[][] = [];
    for (let row = [from]; row.length > 0; ) {
      row = row.flatMap((note) => needs[note]).filter((note) => !seen.has(note) && seen.add(note));
      if (row.length > 0) rows.push(row);
    }
    return rows;
  };

  const listAll = nodes.length <= HERO_LIST_LIMIT;
  const titles = (row: number[]) =>
    row
      .map((note) => nodes[note].title)
      .sort((a, b) => a.localeCompare(b))
      .join(", ");

  return {
    domain,
    edges,
    start: index.get(slipbox.start) ?? 0,
    notes: nodes.map((node, note) => {
      const rows = hops(note);
      const chain = node.ghost
        ? `${node.title}: not written yet`
        : rows.length === 0
          ? `${node.title}: a foundation, nothing to read first`
          : [node.title, ...rows.map(titles)].join(" ← ");
      return {
        id: node.id,
        title: node.title,
        colorKey: `${domain.id}/${node.cluster ?? ""}`,
        tint: Math.max(0, domain.clusters.findIndex((cluster) => cluster.id === node.cluster)),
        ghost: node.ghost,
        radius: noteRadius(node),
        x: node.x,
        y: node.y,
        depth: node.ghost ? deepest + 1 : depthOf(note),
        prerequisites: rows.flat(),
        chain,
        inSlipbox: slipbox.slugs.includes(node.id),
        listed: listAll || slipbox.slugs.includes(node.id),
      };
    }),
  };
}
