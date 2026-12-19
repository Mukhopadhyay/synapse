import Link from "next/link";

import { Button } from "@/components/ui/button";
import { listHref } from "@/lib/content/note-url";
import type { HeroGraphData } from "@/lib/graph/hero-graph";
import { plural } from "@/lib/graph/note-counts";

import { totalCounts, type FieldStats } from "./field-stats";
import { HeroGraph } from "./hero-graph";
import { LoadGraphLink } from "./load-graph-link";

/** "21 notes · 1 field (LLMs)". */
function factLine(fields: FieldStats[]) {
  const names = fields.map((field) => `${field.name}s`).join(", ");
  return `${plural(totalCounts(fields).total, "note")} · ${plural(fields.length, "field")} (${names})`;
}

/** The hero: static copy on the left, the first field's live map on the right; stacked below `split`. */
export function LandingHero({ graph, fields }: { graph: HeroGraphData; fields: FieldStats[] }) {
  return (
    <section aria-labelledby="landing-title" className="grid gap-12 pt-10 pb-24 split:grid-cols-[minmax(0,30rem)_minmax(0,38rem)] split:justify-between split:gap-16 split:pt-18">
      <div className="split:pt-5.5">
        <p className="font-mono text-meta text-faint">Free · open source · no sign-up</p>
        <h1 id="landing-title" className="mt-4 font-serif text-display text-balance text-foreground max-sm:text-display-mobile">
          A map of how ideas lean on each other.
        </h1>
        <p className="mt-9 max-w-120 text-lead text-muted-foreground">
          Synapse is a map of short notes, one idea each, with a line for every <em className="font-serif text-foreground italic">you need to know this first</em>.
          Use it to get ready for an interview, to finally work out what a KV cache is, or to write the note you wish had existed. It starts with large language
          models.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <LoadGraphLink size="lg" arrow className="touch-hit" />
          <Button asChild variant="ghost" size="lg" className="touch-hit">
            <Link href={listHref(graph.domain.id)} prefetch={false}>
              Start revising
            </Link>
          </Button>
        </div>
        <p className="mt-10 font-mono text-meta text-faint">{factLine(fields)}</p>
      </div>
      <HeroGraph data={graph} />
    </section>
  );
}
