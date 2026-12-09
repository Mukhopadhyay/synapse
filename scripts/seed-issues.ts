/**
 * Prints one `gh issue create` command per note waiting to be written (ghost) or finished (stub), read from
 * graph.json, plus the `gh label create` commands those issues need. It runs nothing: review the output, then
 * paste it into a shell (or pipe it to `sh`) yourself.
 *
 * Usage: node scripts/seed-issues.ts [--graph public/graph.json] [--field ai]
 */
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";

import { blobUrl, editUrl, GOOD_FIRST_LABEL, newFileUrl, REPO, SITE_URL } from "../src/config/site.ts";
import { notePath } from "../src/lib/content/note-path.ts";
import { noteHref } from "../src/lib/content/note-url.ts";
import { edgeDefinition, EDGE_KINDS, type EdgeKind, type GraphData, type GraphNode } from "../src/lib/content/schema.ts";
import { fillTemplate } from "../src/lib/content/template.ts";

const LABELS = [
  { name: GOOD_FIRST_LABEL, color: "7057ff", description: "A note or fix that needs no setup" },
  { name: "content", color: "0e8a16", description: "A note in content/" },
];
const fieldLabel = (domain: string) => `field:${domain}`;

/** Single-quotes a value for POSIX shells. */
export const shellQuote = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`;

/** "Requires: Embeddings, Softmax" / "Required by: Transformer", in legend order, for one note. */
export function relationLines(data: GraphData, node: GraphNode): string[] {
  const titles = new Map(data.nodes.map((entry) => [entry.id, entry.title]));
  const groups = new Map<string, string[]>();
  const add = (label: string, id: string) => groups.set(label, [...(groups.get(label) ?? []), titles.get(id) ?? id]);
  const order = (kind: EdgeKind) => EDGE_KINDS.indexOf(kind);

  for (const edge of [...data.edges].sort((a, b) => order(a.kind) - order(b.kind))) {
    const definition = edgeDefinition(edge.kind);
    if (edge.source === node.id) add(definition.label, edge.target);
    else if (edge.target === node.id) add(definition.directed ? (definition.inverseLabel ?? definition.label) : definition.label, edge.source);
  }
  return [...groups].map(([label, names]) => `- ${label}: ${names.join(", ")}`);
}

export function issueFor(data: GraphData, node: GraphNode) {
  const file = notePath(node);
  const title = `${node.ghost ? "Write" : "Finish"}: ${node.title}`;
  const link = node.ghost ? newFileUrl(file, fillTemplate(data.template, node.title)) : editUrl(file);
  const relations = relationLines(data, node);
  const body = [
    node.ghost
      ? `Other notes already link to **${node.title}**, but nobody has written it yet.`
      : `**${node.title}** is a stub: it has a title and a summary but stops short.`,
    "",
    node.summary ? `**Summary:** ${node.summary}` : "**Summary:** not written yet. One sentence a newcomer can follow.",
    "",
    "**Relations on the map**",
    ...(relations.length > 0 ? relations : ["- None yet"]),
    "",
    `**${node.ghost ? "Write it" : "Finish it"}:** [open \`${file}\` in GitHub's editor](${link})${node.ghost ? ", prefilled from the template" : ""}.`,
    `See it on the map: ${SITE_URL}${noteHref(node.domain, node.id)}`,
    "",
    "A finished note has:",
    "- [ ] a one-sentence summary",
    "- [ ] a few short paragraphs that explain it",
    "- [ ] one example, formula or code snippet",
    "- [ ] at least one paper or official doc under `resources`",
    "- [ ] relations you can say out loud",
    "",
    `Style: ${blobUrl("CONTENT_GUIDE.md")}`,
  ].join("\n");
  return { title, body, labels: [GOOD_FIRST_LABEL, "content", fieldLabel(node.domain)] };
}

/** Ghosts first (the map points at them), then stubs; most-linked first within each. */
export function seedCommands(data: GraphData, field?: string) {
  const waiting = data.nodes
    .filter((node) => (node.ghost || node.stub) && (!field || node.domain === field))
    .sort((a, b) => Number(b.ghost) - Number(a.ghost) || b.relationCount - a.relationCount || a.title.localeCompare(b.title));
  const repo = `${REPO.owner}/${REPO.name}`;
  const domains = [...new Set(waiting.map((node) => node.domain))].sort();

  const labels = [
    ...LABELS,
    ...domains.map((domain) => ({ name: fieldLabel(domain), color: "c5def5", description: `A note in content/${domain}/` })),
  ].map((label) => `gh label create ${shellQuote(label.name)} --repo ${repo} --color ${label.color} --description ${shellQuote(label.description)} --force`);

  const issues = waiting.map((node) => {
    const issue = issueFor(data, node);
    const flags = issue.labels.map((label) => `--label ${shellQuote(label)}`).join(" ");
    return `gh issue create --repo ${repo} --title ${shellQuote(issue.title)} ${flags} --body ${shellQuote(issue.body)}`;
  });
  return { labels, issues };
}

if (import.meta.main) {
  const { values: args } = parseArgs({ options: { graph: { type: "string", default: "public/graph.json" }, field: { type: "string" } } });
  const data: GraphData = JSON.parse(await readFile(args.graph, "utf8"));
  const { labels, issues } = seedCommands(data, args.field);
  console.log(`# ${issues.length} issues for ${REPO.owner}/${REPO.name}. Nothing has been run: review, then paste into a shell.\n`);
  console.log("# Labels (safe to re-run: --force updates them)");
  console.log(labels.join("\n"));
  console.log("\n# Issues");
  console.log(issues.join("\n\n"));
}
