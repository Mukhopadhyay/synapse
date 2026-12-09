/** The production address, for absolute links (issues, previews, canonicals). Override with NEXT_PUBLIC_SITE_URL. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://synapse-kappa-three.vercel.app").replace(/\/$/, "");

/** The branch every GitHub link points at. Renaming the default branch is a one-line change here. */
export const REPO_BRANCH = "master";

/** The GitHub repo every "Edit" and "Write this note" link points at. */
export const REPO = { owner: "Mukhopadhyay", name: "synapse", branch: REPO_BRANCH } as const;

export const repoUrl = `https://github.com/${REPO.owner}/${REPO.name}`;

/** A file in the repo as GitHub renders it. */
export function blobUrl(path: string) {
  return `${repoUrl}/blob/${REPO_BRANCH}/${path}`;
}

/** GitHub's editor for an existing file. */
export function editUrl(path: string) {
  return `${repoUrl}/edit/${REPO_BRANCH}/${path}`;
}

/** GitHub's new-file page with the path and contents prefilled. */
export function newFileUrl(path: string, contents: string) {
  const query = new URLSearchParams({ filename: path, value: contents });
  return `${repoUrl}/new/${REPO_BRANCH}?${query}`;
}

/** Open issues carrying one label, e.g. the seeded "good first issue" notes. */
export function issuesWithLabel(label: string) {
  return `${repoUrl}/issues?${new URLSearchParams({ q: `is:open is:issue label:"${label}"` })}`;
}

/** The label `scripts/seed-issues.ts` puts on every ghost and stub it files. */
export const GOOD_FIRST_LABEL = "good first issue";
