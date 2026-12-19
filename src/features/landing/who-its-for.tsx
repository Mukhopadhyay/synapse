import Link from "next/link";

import { plural, type NoteCounts } from "@/lib/graph/note-counts";

import { LandingProse } from "./landing-section";

const linkClass = "rounded-chip text-foreground underline-offset-4 hover:underline";

type Props = {
  counts: NoteCounts;
  /** The first field's list view. */
  listHref: string;
  /** The first field's first written note, for "Read the RAG note". */
  example: { label: string; href: string } | null;
};

function Audience({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-note-heading text-foreground">{title}</h3>
      <p className="mt-2 text-note-body text-muted-foreground">{children}</p>
    </div>
  );
}

/** Section 02: the three people the notes serve, each with a way in. Every count comes from the build. */
export function WhoItsFor({ counts, listHref, example }: Props) {
  const stubs = counts.stubs === 1 ? "1 note is a stub" : `${counts.stubs} notes are stubs`;
  const unwritten = `${counts.unwritten} ${counts.unwritten === 1 ? "is" : "are"} not written yet`;
  return (
    <>
      <LandingProse>
        <p>
          The same {plural(counts.total, "note")} serve people revising for an interview, engineers who want to know how a piece works, and contributors looking for a
          first pull request.
        </p>
      </LandingProse>
      <div className="mt-8 grid gap-8 split:grid-cols-3">
        <Audience title="Revise a field before an interview">
          Every note lists what it requires, so a gap leads straight to the note that fills it. Mark notes as studied and your progress stays in this browser.{" "}
          <Link href={listHref} prefetch={false} className={linkClass}>
            See the list view
          </Link>
        </Audience>
        <Audience title="Read one idea at a time">
          Each note is one idea with a summary and an example, linked to what it builds on and what it is easily confused with.
          {example && (
            <>
              {" "}
              <Link href={example.href} prefetch={false} className={linkClass}>
                Read the {example.label} note
              </Link>
            </>
          )}
        </Audience>
        <Audience title="Write your first pull request">
          {stubs} and {unwritten}. Each is a Markdown file in a public repo, and the map rebuilds on every merge.{" "}
          <Link href="/contribute" prefetch={false} className={linkClass}>
            Read the contribution guide
          </Link>
        </Audience>
      </div>
    </>
  );
}
