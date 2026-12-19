import { cn } from "@/lib/utils";

type Props = { id: string; number: string; title: string; children: React.ReactNode; figure?: React.ReactNode };

/**
 * A numbered landing section: mono number and title on the left, content on the right; one column below `split`.
 * With a `figure`, it takes the hero's columns instead: number, title and content on the left, the figure on the right.
 */
export function LandingSection({ id, number, title, children, figure }: Props) {
  const heading = (
    <div>
      <p className="font-mono text-meta text-faint">{number}</p>
      <h2 id={`${id}-title`} className="mt-3 text-note-summary font-semibold text-foreground">
        {title}
      </h2>
    </div>
  );
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        "grid border-t border-border py-12",
        figure
          ? "gap-10 split:grid-cols-[minmax(0,30rem)_minmax(0,38rem)] split:justify-between split:gap-16"
          : "gap-5 split:grid-cols-[15.5rem_minmax(0,1fr)] split:gap-0",
      )}
    >
      {figure ? (
        <>
          <div className="flex min-w-0 flex-col gap-5">
            {heading}
            {children}
          </div>
          {figure}
        </>
      ) : (
        <>
          {heading}
          <div className="min-w-0">{children}</div>
        </>
      )}
    </section>
  );
}

/** Body copy in a landing section. */
export function LandingProse({ children }: { children: React.ReactNode }) {
  return <div className="flex max-w-180 flex-col gap-4 text-note-body text-muted-foreground">{children}</div>;
}
