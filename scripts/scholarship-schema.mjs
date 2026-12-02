// Writes docs/scholarship-snapshot.schema.json, the JSON Schema of the scholarship snapshot, from
// the contract's Zod schema (src/lib/scholarship-snapshot.ts, spec #153). Run after the Zod schema
// changes, then commit the output; scripts/scholarship-schema.test.mjs fails until then:
//   npm run scholarship-schema
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "astro/zod";
import { snapshotSchema } from "../src/lib/scholarship-snapshot.ts";

const out = fileURLToPath(new URL("../docs/scholarship-snapshot.schema.json", import.meta.url));
writeFileSync(out, `${JSON.stringify(z.toJSONSchema(snapshotSchema), null, 2)}\n`);
console.log(`Wrote ${out}`);
