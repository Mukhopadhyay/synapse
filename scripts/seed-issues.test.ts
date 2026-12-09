import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { GraphData, GraphNode } from "../src/lib/content/schema.ts";
import { issueFor, seedCommands, shellQuote } from "./seed-issues.ts";

const node = (id: string, title: string, extra: Partial<GraphNode> = {}): GraphNode => ({
  id, title, tags: [], aliases: [], domain: "ai", cluster: "attention", ghost: false, stub: false, importance: 0, relationCount: 1, x: 0, y: 0, ...extra,
});

const data: GraphData = {
  version: 1,
  template: "---\ntitle: {{title}}\n---\n",
  domains: [{ id: "ai", name: "LLM", color: "domain-1", clusters: [{ id: "attention", name: "Attention" }] }],
  nodes: [node("attention", "Attention", { stub: true, summary: "Lets tokens weigh each other." }), node("kv-cache", "KV cache", { ghost: true }), node("transformer", "Transformer")],
  edges: [
    { source: "transformer", target: "attention", kind: "requires" },
    { source: "attention", target: "kv-cache", kind: "related" },
  ],
};

describe("pnpm seed-issues", () => {
  it("quotes values for the shell, apostrophes included", () => {
    assert.equal(shellQuote("GitHub's editor"), `'GitHub'\\''s editor'`);
  });

  it("files ghosts and stubs only, ghosts first, with the shared labels", () => {
    const { issues, labels } = seedCommands(data);
    assert.equal(issues.length, 2);
    assert.match(issues[0], /--title 'Write: KV cache'/);
    assert.match(issues[1], /--title 'Finish: Attention'/);
    assert.ok(labels.some((label) => label.includes("'field:ai'")));
  });

  it("lists the note's relations both ways and links the right editor", () => {
    const stub = issueFor(data, data.nodes[0]);
    assert.match(stub.body, /- Required by: Transformer/);
    assert.match(stub.body, /- Related: KV cache/);
    assert.match(stub.body, /\/edit\/[^/]+\/content\/ai\/attention\/attention\.md/);
    const ghost = issueFor(data, data.nodes[1]);
    assert.match(ghost.body, /\/new\/[^?]+\?filename=content%2Fai%2Fattention%2Fkv-cache\.md/);
  });
});
