# Synapse

A map of how ideas lean on each other, starting with large language models.

**[synapse-kappa-three.vercel.app](https://synapse-kappa-three.vercel.app)**

[![CI](https://github.com/Mukhopadhyay/synapse/actions/workflows/ci.yml/badge.svg)](https://github.com/Mukhopadhyay/synapse/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![Notes: CC BY-SA 4.0](https://img.shields.io/badge/notes-CC%20BY--SA%204.0-lightgrey)](content/LICENSE)

![The Synapse map with the Attention note open](docs/media/map-note.png)

## What it is

Synapse explains one concept per short note and draws a line for every dependency: what to read first, what builds on it, and what it's easily confused with. You can start at whatever you're curious about and walk backwards until it makes sense. Notes nobody has written yet still show on the map as hollow circles, so you can see what's missing.

## Who it's for

- **Interview prep.** Find the concepts under the one you're asked about, and mark what you've studied as you go.
- **Curious readers.** Follow "requires" lines back to the basics, or "contrasts" lines to the alternatives.
- **First-time open-source contributors.** A note is one Markdown file. Writing one takes no setup beyond a GitHub account.

## How notes work

Every note is a Markdown file in [`content/`](content/). Its path is its identity, and its frontmatter draws the map:

```yaml
# content/ai/attention/self-attention.md
---
title: Self-attention
summary: Attention where a sequence attends to itself, so each token is rebuilt from the tokens around it.
level: intermediate
extends: [attention]
requires: [dot-product, softmax]
---
```

There are four relations: `requires` (you need this first), `extends` (this is a kind of that), `related` and `contrasts`. A target nobody has written yet becomes a ghost note on the map instead of an error. Dates and contributors come from Git, never from the file. See [CONTENT_GUIDE.md](CONTENT_GUIDE.md) for how notes read and [CONTRIBUTING.md](CONTRIBUTING.md) for the full format.

## Contribute in 2 minutes

1. Pick a hollow circle (not written yet) or a stub on the map, or an issue labelled [`good first issue`](https://github.com/Mukhopadhyay/synapse/issues?q=is%3Aopen+is%3Aissue+label%3A%22good+first+issue%22).
2. Press "Write this note on GitHub". The file opens in GitHub's editor, prefilled from the template.
3. Write a summary, a few short paragraphs, one example and a source, then open a pull request.

Checks run on every pull request and say what to fix in plain words. The [contribute page](https://synapse-kappa-three.vercel.app/contribute) walks through it with the notes waiting to be written.

## Local development

Node 24 and pnpm are required.

```sh
pnpm i
pnpm dev          # build the graph from content/, then run the site
pnpm test         # build-script and map tests
pnpm build        # build the graph, then the static export in out/
pnpm check        # everything CI runs: typecheck, lint, test, content, build, links
```

`pnpm check:content` validates the notes alone, which is quick. It catches unknown keys, typos in links, duplicate slugs, loops in `requires` or `extends`, and notes that depend on harder ones.

## Stack

Next.js (static export), TypeScript, Tailwind CSS, shadcn/ui on Radix, Zustand, a Canvas 2D map with d3-force and graphology, unified/remark/rehype with KaTeX and Shiki, and MiniSearch. There's no server or database: Git holds the content, a build script turns it into a static graph, and the site is plain files.

## Licence

The code is [MIT](LICENSE). The notes in `content/` are [CC BY-SA 4.0](content/LICENSE).
