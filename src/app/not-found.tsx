import type { Metadata } from "next";

import { repoUrl } from "@/config/site";
import { LandingFooter } from "@/features/landing/landing-footer";
import { LandingHeader } from "@/features/landing/landing-header";
import { LoadGraphLink } from "@/features/landing/load-graph-link";
import { NotFoundSearch } from "@/features/not-found/not-found-search";
import { loadGraph } from "@/lib/content/load-note";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/** Every unknown address (out/404.html): the site header, one sentence, a search seeded from the address, and the way back to the map. */
export default async function NotFound() {
  const data = await loadGraph();
  const entries = data.nodes
    .filter((node) => !node.ghost)
    .map(({ id, title, aliases, domain, summary }) => ({ id, title, aliases, domain, summary }));

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-300 flex-col px-4 sm:px-6">
      <LandingHeader />
      <main className="flex flex-1 flex-col items-start gap-8 pt-16 pb-24 sm:pt-24">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-meta text-faint">404</p>
          <h1 className="font-serif text-display-small text-balance text-foreground max-sm:text-note-title">This page isn&apos;t on the map.</h1>
          <p className="max-w-116 text-lead text-muted-foreground">The address may be mistyped, or the note may have moved. Search for it, or open the map and look around.</p>
        </div>
        <NotFoundSearch entries={entries} domains={data.domains.map((domain) => domain.id)} template={data.template} />
        <LoadGraphLink size="lg" arrow>
          Open the map
        </LoadGraphLink>
      </main>
      <LandingFooter repo={repoUrl} />
    </div>
  );
}
