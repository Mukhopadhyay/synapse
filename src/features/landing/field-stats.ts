import type { DomainColor } from "@/lib/content/relations";
import type { GraphData } from "@/lib/content/schema";
import { countNotes, type NoteCounts } from "@/lib/graph/note-counts";

export type FieldStats = {
  id: string;
  name: string;
  color: DomainColor;
  /** Written + stubs + unwritten. */
  notes: number;
  written: number;
  stubs: number;
  /** Slugs other notes link to that have no file yet (ghosts). */
  unwritten: number;
};

/** Per-field counts for the landing page, straight from graph.json at build time. */
export function fieldStats(data: GraphData): FieldStats[] {
  return data.domains.map((domain) => {
    const { total, ...counts } = countNotes(data.nodes.filter((node) => node.domain === domain.id));
    return { id: domain.id, name: domain.name, color: domain.color, notes: total, ...counts };
  });
}

/** Counts across every field. */
export function totalCounts(stats: FieldStats[]): NoteCounts {
  return stats.reduce(
    (sum, field) => ({ total: sum.total + field.notes, written: sum.written + field.written, stubs: sum.stubs + field.stubs, unwritten: sum.unwritten + field.unwritten }),
    { total: 0, written: 0, stubs: 0, unwritten: 0 },
  );
}
