"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { ArrowLink } from "@/features/contribute/section";
import { noteHref, parseGraphPath } from "@/lib/content/note-url";
import { proposeUrl } from "@/lib/content/propose-url";

export type NotFoundEntry = { id: string; title: string; aliases: string[]; domain: string; summary?: string };

const RESULT_LIMIT = 5;

/** The static 404 page is the same file for every unknown address, so the address is read once it's in the browser. */
const subscribe = () => () => {};
const currentPath = () => window.location.pathname;
const noPath = () => null;

const words = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Exact title first, then a title prefix, then an alias, then notes containing every word. */
function rank(entry: NotFoundEntry, query: string) {
  const needle = query.trim().toLowerCase();
  const title = entry.title.toLowerCase();
  const names = [title, ...entry.aliases.map((alias) => alias.toLowerCase())];
  if (title === needle || entry.id === needle) return 0;
  if (title.startsWith(needle)) return 1;
  if (names.slice(1).some((alias) => alias === needle || alias.startsWith(needle))) return 2;
  const haystack = words([entry.id, ...names].join(" "));
  const wanted = words(needle);
  if (wanted.length > 0 && wanted.every((word) => haystack.some((candidate) => candidate.startsWith(word)))) return 3;
  return null;
}

/** "kv-cache" → "Kv cache", the title a proposed note starts with. */
const titleFromSlug = (slug: string) => {
  const text = slug.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** The 404's search: prefilled from the unknown address, with "Propose this note" when the address looks like a note. */
export function NotFoundSearch({ entries, domains, template }: { entries: NotFoundEntry[]; domains: string[]; template: string }) {
  const pathname = useSyncExternalStore(subscribe, currentPath, noPath);
  const route = parseGraphPath(pathname);
  const missingNote = route?.slug && domains.includes(route.domain) && !entries.some((entry) => entry.id === route.slug) ? { domain: route.domain, slug: route.slug } : null;
  const guess = (route?.slug ?? pathname?.split("/").filter(Boolean).at(-1) ?? "").replace(/\.html$/, "").replace(/-/g, " ");

  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? guess;

  const results = query.trim()
    ? entries
        .map((entry) => ({ entry, score: rank(entry, query) }))
        .filter((result): result is { entry: NotFoundEntry; score: number } => result.score !== null)
        .sort((a, b) => a.score - b.score || a.entry.title.localeCompare(b.entry.title))
        .slice(0, RESULT_LIMIT)
    : [];

  return (
    <div className="flex w-full max-w-120 flex-col gap-3">
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-icon -translate-y-1/2 text-faint" />
        <Input type="search" aria-label="Search notes" placeholder="Search notes" value={query} onChange={(event) => setTyped(event.target.value)} className="pl-8.5" />
      </div>
      {results.length > 0 ? (
        <ul aria-label="Notes that match" className="flex flex-col">
          {results.map(({ entry }) => (
            <li key={entry.id}>
              <Link
                href={noteHref(entry.domain, entry.id)}
                className="flex flex-col rounded-control px-3 py-2 transition-colors duration-instant hover:bg-surface-raised"
              >
                <span className="text-ui text-foreground">{entry.title}</span>
                {entry.summary && <span className="text-ui-small font-normal text-muted-foreground">{entry.summary}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        query.trim() && <p className="px-3 text-ui-small font-normal text-faint">No notes match &ldquo;{query.trim()}&rdquo;.</p>
      )}
      {missingNote && (
        <p className="px-3 text-ui-small font-normal text-muted-foreground">
          Nobody has written &ldquo;{titleFromSlug(missingNote.slug)}&rdquo; yet.{" "}
          <ArrowLink href={proposeUrl(titleFromSlug(missingNote.slug), missingNote.domain, template)} external>
            Propose this note
          </ArrowLink>
        </p>
      )}
    </div>
  );
}
