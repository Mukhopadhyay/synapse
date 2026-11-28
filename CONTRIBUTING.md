# Contributing to Synapse

Synapse is a map of how ideas connect. Every note is one Markdown file in `content/`, and the map is built from those files. You don't need to touch any code to add or improve a note.

## Three ways to help

- **Write a ghost note.** Hollow circles on the map are notes that other notes already link to. Open one and press "Write this note on GitHub": the file opens prefilled. Each one also has an issue labelled [`good first issue`](https://github.com/Mukhopadhyay/synapse/issues?q=is%3Aopen+is%3Aissue+label%3A%22good+first+issue%22).
- **Finish a stub.** A stub has a title and summary but under 100 words. Add the explanation, an example, or the relations it's missing.
- **Improve a note.** Every note has an "Edit on GitHub" link.

## Writing a note

A note lives at `content/<field>/<cluster>/<slug>.md`. The file name is the slug and the address, the first folder is the field, and the second is the cluster.

```yaml
---
title: Retrieval-augmented generation
summary: Ground a model's answer in documents fetched at query time.
level: intermediate        # foundational | intermediate | advanced
tags: [rag]
aliases: [RAG]
requires: [vector-database, chunking]
related: [fine-tuning]
---

A few short paragraphs. Link other notes with [[embeddings]].
```

Only `title` is required. A note with 100 words of prose or more counts as written rather than a stub, and a written note needs at least one entry under `resources` (a paper or official doc) and one example, formula or code block in the body. The four relations are `requires`, `extends`, `related` and `contrasts`; each slug becomes a line on the map, and a slug nobody has written yet becomes a ghost note. `requires` and `extends` point from a note to what it builds on, so they can't loop back, and a note can't depend on one with a harder `level`. Dates and contributors come from Git, so never type them in.

A URL alone on its own line becomes a link card, and `!` right before it (`!https://…`) makes a large card with the page's image; previews are fetched at build time into `content/.link-previews.json`, which you commit (`pnpm previews` refreshes them).

See [CONTENT_GUIDE.md](CONTENT_GUIDE.md) for tone and style.

## Checking your note locally

```sh
pnpm install
pnpm check:content   # validates every note in a few seconds
pnpm dev             # runs the site with your note on the map
```

`pnpm check:content` fails on unknown frontmatter keys, a link that's one typo away from a real note, duplicate slugs, a link from a note to itself, a loop in `requires` or `extends`, a note that depends on a harder one, a folder that isn't a cluster listed in `_domain.yml`, and a written note with no source or example. It warns, without failing, about links to notes nobody has written yet and about a dependency the note already reaches another way. `pnpm dev` and `pnpm build` report the level, source and example rules as warnings, so a half-finished note still shows on the map; the check on your pull request still fails on them.

`pnpm check` runs everything GitHub Actions runs on your pull request: typecheck, lint, tests, the content check, the build and a check that no internal link is broken. The error messages are the same in both places.

## Branches and pull requests

Branch off the default branch, open a pull request, and fill in the template: which note, which relations, and which sources you checked.
