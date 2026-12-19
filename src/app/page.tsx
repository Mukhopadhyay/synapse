import type { Metadata } from "next";

import { repoUrl } from "@/config/site";
import { ArrowLink } from "@/features/contribute/section";
import { SLIPBOX } from "@/config/slipbox";
import { Colophon } from "@/features/landing/colophon";
import { fieldStats, firstWrittenNote, totalCounts, type FieldStats } from "@/features/landing/field-stats";
import { FieldsTable } from "@/features/landing/fields-table";
import { LandingFooter } from "@/features/landing/landing-footer";
import { LandingHeader } from "@/features/landing/landing-header";
import { LandingHero } from "@/features/landing/landing-hero";
import { LandingProse, LandingSection } from "@/features/landing/landing-section";
import { LoadGraphLink } from "@/features/landing/load-graph-link";
import { RelationLegend } from "@/features/landing/relation-legend";
import { SlipboxFigure } from "@/features/landing/slipbox-figure";
import { WhoItsFor } from "@/features/landing/who-its-for";
import { loadGraph } from "@/lib/content/load-note";
import { listHref, noteHref } from "@/lib/content/note-url";
import { proposeUrl } from "@/lib/content/propose-url";
import type { GraphData } from "@/lib/content/schema";
import { heroGraph } from "@/lib/graph/hero-graph";
import { slipboxCards } from "@/lib/graph/slipbox-cards";

export const metadata: Metadata = {
  title: { absolute: "Synapse — a map of how ideas lean on each other" },
  description:
    "Synapse explains one concept per short note and draws a line for every dependency: what to read first, what builds on it, what it's easily confused with.",
};

/** Fig. 1's cards, from graph.json at build time. A slipbox that no longer matches the content fails the build. */
function slipboxFigure(data: GraphData, fields: FieldStats[]) {
  const { slipbox, problems } = slipboxCards(data, SLIPBOX);
  if (!slipbox) throw new Error(`The landing page's Fig. 1 can't be drawn:\n${problems.join("\n")}`);
  const field = fields.find((entry) => entry.id === slipbox.domain)!;
  return { slipbox, field: field.name, fieldNotes: field.notes };
}

/**
 * The landing page in front of the graph. Every count, the hero graph and Fig. 1 come from graph.json at build time;
 * the hero graph ships its positions precomputed, so no layout or map renderer code loads here.
 */
export default async function LandingPage() {
  const data = await loadGraph();
  const fields = fieldStats(data);
  const firstDomain = data.domains[0]?.id;
  if (!firstDomain) throw new Error("The landing page needs at least one field in content/.");
  const example = firstWrittenNote(data, firstDomain);

  return (
    <div className="mx-auto w-full max-w-300 px-4 sm:px-6">
      <LandingHeader />
      <main>
        <LandingHero graph={heroGraph(data, firstDomain, SLIPBOX)} fields={fields} />

        <LandingSection id="the-idea" number="01" title="The idea" figure={<SlipboxFigure {...slipboxFigure(data, fields)} />}>
          <LandingProse>
            <p>
              Most explanations start somewhere in the middle. They assume you already know three other things, and rarely say which.{" "}
              <strong className="font-medium text-foreground">Synapse makes those assumptions explicit.</strong> Every note says what it requires, what it
              extends and what it contrasts with — so you can start at whatever you&apos;re curious about and walk backwards until it makes sense.
            </p>
            <p>Notes are short on purpose: one idea, a summary sentence, an example. The map does the rest.</p>
          </LandingProse>
        </LandingSection>

        <LandingSection id="who-its-for" number="02" title="Who Synapse is for">
          <WhoItsFor
            counts={totalCounts(fields)}
            listHref={listHref(firstDomain)}
            example={example && { label: example.label, href: noteHref(firstDomain, example.id) }}
          />
        </LandingSection>

        <LandingSection id="reading-the-map" number="03" title="Reading the map">
          <LandingProse>
            <p>Each dot is a note, sized by how much depends on it. Colour is the field. Hover anything to quiet the rest of the map; click to read it.</p>
          </LandingProse>
          <RelationLegend />
        </LandingSection>

        <LandingSection id="the-fields" number="04" title="The fields">
          <LandingProse>
            <p>Large language models first. Fields link across each other — a KV cache is a cache, after all.</p>
          </LandingProse>
          <FieldsTable fields={fields} />
        </LandingSection>

        <LandingSection id="write-a-note" number="05" title="Write a note">
          <LandingProse>
            <p>
              Every note is a Markdown file in a public repository, and the map is rebuilt from those files on every merge. Finish a stub, write one of the
              hollow circles, or fix something that&apos;s wrong.
            </p>
          </LandingProse>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
            <ArrowLink href="/contribute">How contributing works</ArrowLink>
            <ArrowLink href={proposeUrl("Your note title", firstDomain, data.template)} external>
              Draft a note in your browser
            </ArrowLink>
          </div>
        </LandingSection>

        <LandingSection id="colophon" number="06" title="Colophon">
          <Colophon />
        </LandingSection>

        <section aria-label="Open the map" className="flex flex-col gap-8 border-t border-border py-24 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-lg font-serif text-display-small text-balance text-foreground max-sm:text-note-title">
            Start anywhere. The map keeps your place.
          </p>
          <LoadGraphLink size="lg" arrow className="self-start sm:self-auto" />
        </section>
      </main>
      <LandingFooter repo={repoUrl} />
    </div>
  );
}
