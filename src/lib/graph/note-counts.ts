import type { GraphNode } from "@/lib/content/schema";

/** Every note on the map, split by status. `total` always equals written + stubs + unwritten. */
export type NoteCounts = { total: number; written: number; stubs: number; unwritten: number };

export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function countNotes(nodes: Pick<GraphNode, "ghost" | "stub">[]): NoteCounts {
  const unwritten = nodes.filter((node) => node.ghost).length;
  const stubs = nodes.filter((node) => !node.ghost && node.stub).length;
  const written = nodes.length - unwritten - stubs;
  return { total: nodes.length, written, stubs, unwritten };
}

/** "1 written, 17 stubs, 3 not written yet" */
export function describeBreakdown({ written, stubs, unwritten }: Omit<NoteCounts, "total">) {
  return `${written} written, ${plural(stubs, "stub")}, ${unwritten} not written yet`;
}

/** "21 notes: 1 written, 17 stubs, 3 not written yet", the one wording every page uses. */
export function describeCounts(counts: NoteCounts) {
  return `${plural(counts.total, "note")}: ${describeBreakdown(counts)}`;
}
