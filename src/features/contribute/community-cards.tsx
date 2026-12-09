import { blobUrl, GOOD_FIRST_LABEL, issuesWithLabel } from "@/config/site";

import { ArrowLink } from "./section";

function Card({ title, children, link }: { title: string; children: React.ReactNode; link: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-surface border border-border bg-surface p-6">
      <h3 className="text-ui font-semibold text-foreground">{title}</h3>
      <p className="text-ui font-normal text-muted-foreground">{children}</p>
      {link}
    </div>
  );
}

/** Good first notes (the seeded issues), the style guide and the licences. */
export function CommunityCards() {
  return (
    <div className="mt-16 grid gap-4 md:grid-cols-3">
      <Card title="Good first notes" link={<ArrowLink href={issuesWithLabel(GOOD_FIRST_LABEL)} external>Browse issues</ArrowLink>}>
        Every note waiting to be written or finished has an issue labelled{" "}
        <code className="rounded-chip bg-surface-raised px-1.5 font-mono text-code">{GOOD_FIRST_LABEL}</code>, with its summary, its relations and a link
        that opens the file prefilled.
      </Card>
      <Card title="Style guide" link={<ArrowLink href={blobUrl("CONTENT_GUIDE.md")} external>Read the style guide</ArrowLink>}>
        Plain, short, sentence case. One idea per note, one sentence of summary, and only the relations you can say out loud.
      </Card>
      <Card title="Licence" link={<ArrowLink href={blobUrl("content/LICENSE")} external>Read the licence</ArrowLink>}>
        Notes are shared under CC BY-SA 4.0 and the code under MIT. By opening a pull request you agree your note is shared the same way.
      </Card>
    </div>
  );
}
