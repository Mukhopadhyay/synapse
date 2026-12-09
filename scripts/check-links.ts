/**
 * Checks every internal link in the static export: each href and src that starts with "/" must point at a file
 * in the out folder (as-is, as <path>.html or as <path>/index.html). Run after `next build`.
 *
 * Usage: node scripts/check-links.ts [--out <dir>]
 */
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { parseArgs, styleText } from "node:util";

import { fromHtml } from "hast-util-from-html";
import { visit } from "unist-util-visit";

const LINK_ATTRIBUTES = ["href", "src"] as const;

const exists = (file: string) =>
  stat(file).then(
    (info) => info.isFile(),
    () => false,
  );

/** Internal paths an HTML page links to, without query or fragment. */
export function internalLinks(html: string): string[] {
  const links = new Set<string>();
  visit(fromHtml(html), "element", (node) => {
    for (const attribute of LINK_ATTRIBUTES) {
      const value = node.properties?.[attribute];
      if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) continue;
      const pathname = value.split(/[?#]/)[0];
      if (pathname) links.add(decodeURI(pathname));
    }
  });
  return [...links];
}

/** Whether a site path resolves to a file in the export. */
export async function resolves(outDir: string, pathname: string) {
  const target = path.join(outDir, pathname);
  return (await exists(target)) || (await exists(`${target.replace(/\/$/, "")}.html`)) || (await exists(path.join(target, "index.html")));
}

/** Every broken internal link in the export, keyed by the page it appears on. */
export async function findBrokenLinks(outDir: string) {
  const pages = (await readdir(outDir, { recursive: true })).filter((file) => file.endsWith(".html")).sort();
  const broken = new Map<string, string[]>();
  const checked = new Map<string, boolean>();
  for (const page of pages) {
    for (const link of internalLinks(await readFile(path.join(outDir, page), "utf8"))) {
      if (!checked.has(link)) checked.set(link, await resolves(outDir, link));
      if (!checked.get(link)) broken.set(page, [...(broken.get(page) ?? []), link]);
    }
  }
  return { pages: pages.length, links: checked.size, broken };
}

if (import.meta.main) {
  const { values: args } = parseArgs({ options: { out: { type: "string", default: "out" } } });
  const outDir = path.resolve(args.out);
  if (!(await stat(outDir).catch(() => null))) {
    console.log(styleText("red", `There's no ${args.out}/ folder yet. Run pnpm build first.`));
    process.exit(1);
  }

  const { pages, links, broken } = await findBrokenLinks(outDir);
  for (const [page, targets] of broken) {
    console.log(`${styleText("red", "broken link")} ${styleText("bold", page)}`);
    for (const target of targets) console.log(`  ${target} — no page or file at this address.`);
  }
  const count = [...broken.values()].reduce((sum, targets) => sum + targets.length, 0);
  if (count > 0) {
    console.log(styleText("red", `\n${count} broken ${count === 1 ? "link" : "links"} across ${broken.size} ${broken.size === 1 ? "page" : "pages"}.`));
    process.exit(1);
  }
  console.log(styleText("green", `Checked ${links} internal links across ${pages} pages. None are broken.`));
}
