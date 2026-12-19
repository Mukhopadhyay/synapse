import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { GraphData, GraphEdge, GraphNode } from "../src/lib/content/schema.ts";
import { HERO_LIST_LIMIT, heroGraph } from "../src/lib/graph/hero-graph.ts";

const node = (id: string, extra: Partial<GraphNode> = {}): GraphNode => ({
  id,
  title: id[0].toUpperCase() + id.slice(1),
  tags: [],
  aliases: [],
  domain: "ai",
  cluster: "core",
  ghost: false,
  stub: true,
  importance: 0,
  relationCount: 0,
  x: 0,
  y: 0,
  ...extra,
});
const edge = (source: string, target: string, kind: GraphEdge["kind"] = "requires"): GraphEdge => ({ source, target, kind });

const graph = (nodes: GraphNode[], edges: GraphEdge[]): GraphData => ({
  version: 1,
  template: "",
  domains: [
    { id: "ai", name: "LLM", color: "domain-1", clusters: [{ id: "core", name: "Core" }] },
    { id: "web", name: "Web", color: "domain-2", clusters: [] },
  ],
  nodes,
  edges,
});

const data = graph(
  [node("tokens"), node("embeddings"), node("softmax"), node("attention"), node("lora"), node("flash", { ghost: true }), node("caching", { domain: "web" })],
  [
    edge("attention", "embeddings"),
    edge("attention", "softmax"),
    edge("embeddings", "tokens"),
    edge("lora", "attention", "extends"),
    edge("attention", "flash", "related"),
    edge("attention", "tokens", "mentions"),
    edge("attention", "caching"),
  ],
);

describe("hero graph", () => {
  const hero = heroGraph(data, "ai", { slugs: ["attention"], start: "attention" });
  const byId = Object.fromEntries(hero.notes.map((note) => [note.id, note]));

  it("files the field's notes a–z and keeps only its own relations, without mentions", () => {
    assert.deepEqual(
      hero.notes.map((note) => note.id),
      ["attention", "embeddings", "flash", "lora", "softmax", "tokens"],
    );
    const kinds = hero.edges.map((entry) => entry.kind).sort();
    assert.deepEqual(kinds, ["extends", "related", "requires", "requires", "requires"]);
    assert.equal(hero.start, 0);
  });

  it("ranks each note by its longest requires/extends path, unwritten notes after the deepest", () => {
    assert.equal(byId.tokens.depth, 0);
    assert.equal(byId.embeddings.depth, 1);
    assert.equal(byId.attention.depth, 2);
    assert.equal(byId.lora.depth, 3);
    assert.equal(byId.flash.depth, 4);
  });

  it("reads each chain by hops, and says when there is nothing to read first", () => {
    assert.equal(byId.attention.chain, "Attention ← Embeddings, Softmax ← Tokens");
    assert.equal(byId.lora.chain, "Lora ← Attention ← Embeddings, Softmax ← Tokens");
    assert.equal(byId.tokens.chain, "Tokens: a foundation, nothing to read first");
    assert.equal(byId.flash.chain, "Flash: not written yet");
    const names = (indexes: number[]) => indexes.map((index) => hero.notes[index].id).sort();
    assert.deepEqual(names(byId.lora.prerequisites), ["attention", "embeddings", "softmax", "tokens"]);
  });

  it("lists every note while they fit, and only the slipbox notes past the limit", () => {
    assert.ok(hero.notes.every((note) => note.listed));
    const many = graph(
      Array.from({ length: HERO_LIST_LIMIT + 1 }, (_, i) => node(`n${String(i).padStart(2, "0")}`)),
      [],
    );
    const big = heroGraph(many, "ai", { slugs: ["n03", "n07"], start: "n03" });
    assert.deepEqual(
      big.notes.filter((note) => note.listed).map((note) => note.id),
      ["n03", "n07"],
    );
  });
});
