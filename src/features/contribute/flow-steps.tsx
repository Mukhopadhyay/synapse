import { ContributeSection } from "./section";

const STEPS: { title: string; body: React.ReactNode }[] = [
  { title: "Pick a note", body: "A ghost on the map, a stub from the list, or something search couldn't find." },
  {
    title: "Write it",
    body: (
      <>
        In GitHub&apos;s editor, or locally — <code className="rounded-chip bg-surface-raised px-1.5 font-mono text-code">pnpm dev</code> draws the map from
        your files.
      </>
    ),
  },
  {
    title: "Open a pull request",
    body: (
      <>
        <code className="rounded-chip bg-surface-raised px-1.5 font-mono text-code">pnpm check</code> runs on it: known frontmatter keys, a unique slug,
        links that resolve or become ghosts, no loops in requires or extends, and no note that needs a harder one.
      </>
    ),
  },
  { title: "Merged and live", body: "The site rebuilds and your note joins the map. Your commits stay in its history." },
];

/** The four steps from picking a note to seeing it on the map. */
export function FlowSteps() {
  return (
    <ContributeSection title="From idea to merged">
      <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex flex-col gap-2 border-t border-border-strong pt-4">
            <span className="font-mono text-ui-small font-normal text-faint tabular-nums">{String(index + 1).padStart(2, "0")}</span>
            <h3 className="text-ui font-semibold text-foreground">{step.title}</h3>
            <p className="text-ui font-normal text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </ContributeSection>
  );
}
