import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";

import { findBrokenLinks, internalLinks } from "./check-links.ts";

const site = path.join(import.meta.dirname, "__fixtures__", "site");

describe("pnpm check:links", () => {
  it("reads internal links only, without query or fragment", () => {
    assert.deepEqual(internalLinks('<a href="/a?b#c">x</a><a href="https://x.org">y</a><a href="//cdn.x.org/z">z</a><img src="/i.png">'), ["/a", "/i.png"]);
  });

  it("resolves files, .html pages and folders, and names each broken link with its page", async () => {
    const { broken } = await findBrokenLinks(site);
    assert.deepEqual([...broken], [["index.html", ["/missing"]]]);
  });
});
