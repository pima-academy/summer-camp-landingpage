// The committed JSON Schema of the scholarship snapshot (spec #153, issue #160):
// docs/scholarship-snapshot.schema.json is what the aggregator validates its output against, so it
// must equal `z.toJSONSchema` of the contract's Zod schema (src/lib/scholarship-snapshot.ts).
// `npm run scholarship-schema` regenerates it. Needs no build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "astro/zod";
import { snapshotSchema } from "../src/lib/scholarship-snapshot.ts";
import { root } from "./test-lib.mjs";

test("the committed JSON Schema equals the one generated from the Zod schema", () => {
  const committed = JSON.parse(readFileSync(join(root, "docs/scholarship-snapshot.schema.json"), "utf8"));
  assert.deepEqual(
    committed,
    z.toJSONSchema(snapshotSchema),
    "docs/scholarship-snapshot.schema.json is stale: run `npm run scholarship-schema` and commit it",
  );
  // Zod has no word for it, so the schema sets it by hand.
  const { study } = committed.properties.scholarships.items.properties.listings.items.properties;
  assert.equal(study.uniqueItems, true, "study holds each value once");
});
