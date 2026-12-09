/** Smallest and largest note radius in graph units (px at zoom 1). */
export const NOTE_RADIUS = { min: 5, max: 16 } as const;

/** Ghost rings are never smaller than this, so they read as rings rather than specks. */
export const GHOST_MIN_RADIUS = 6;

/**
 * A note's radius from its importance (PageRank over requires and extends, 0–1): how much depends on it.
 * The square root lifts the middle, so a note a few others build on is visibly bigger than a leaf.
 */
export function noteRadius(node: { importance: number; ghost: boolean }) {
  const size = NOTE_RADIUS.min + (NOTE_RADIUS.max - NOTE_RADIUS.min) * Math.sqrt(Math.min(1, Math.max(0, node.importance)));
  return node.ghost ? Math.max(GHOST_MIN_RADIUS, size) : size;
}

/**
 * Radius from a count of links, for tag nodes (how many notes carry the tag): 3 + 2.2 × links^0.85, capped at 16.
 * 1 link → 5.2, 2 → 7, 4 → 10.2, 8 → 15, 9+ → 16.
 */
export function countRadius(links: number) {
  return Math.min(NOTE_RADIUS.max, 3 + 2.2 * Math.max(0, links) ** 0.85);
}

/** Links on the map (mentions included) that make a note a hub: a breathing halo and a bolder label. */
export const HUB_LINKS = 5;

/** 0 for a note with two links or fewer, 1 for a hub; drives label contrast. */
export function prominence(links: number) {
  return Math.min(1, Math.max(0, (links - 2) / (HUB_LINKS - 2)));
}
