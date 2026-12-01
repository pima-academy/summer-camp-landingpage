// The scholarships /hoc-bong/ shows (src/pages/hoc-bong.astro, spec #153): `loadScholarships`
// reads the snapshot at build time and `scholarshipGroups` splits it into the page's two groups,
// with their headings. Plain TypeScript, so `node --test` imports it
// (scripts/scholarships.test.mjs). The contract itself is src/lib/scholarship-snapshot.ts.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseSnapshot, scholarshipList, type Scholarship, type Snapshot } from "../../lib/scholarship-snapshot.ts";

export type ScholarshipList = ReturnType<typeof scholarshipList>;

/** The snapshot the build reads, relative to the repo root: the fixture (ADR 0008). */
const FIXTURE = "src/data/scholarship-fixture.json";

/** The page's view of the snapshot the build reads; throws when it cannot be read or parsed. */
export async function loadScholarships(input = process.env.SCHOLARSHIPS): Promise<ScholarshipList> {
  const name = input ? `SCHOLARSHIPS=${input}` : FIXTURE;
  const fail = (reason: string) => new Error(`${name}: ${reason}`);
  let text: string;
  try {
    text = await readFile(resolve(process.cwd(), input || FIXTURE), "utf8");
  } catch (e) {
    throw fail(`cannot read the file (${(e as Error).message})`);
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw fail(`not valid JSON (${(e as Error).message})`);
  }
  let snapshot: Snapshot;
  try {
    snapshot = parseSnapshot(json);
  } catch (e) {
    throw fail(`breaks the snapshot contract:\n${(e as Error).message}`);
  }
  return scholarshipList(snapshot);
}

export interface ScholarshipGroup {
  heading: string;
  scholarships: Scholarship[];
  /** The line shown instead of the list when the group is empty; a group without one is left out. */
  empty?: string;
}

/** "Đang nhận hồ sơ", always shown, then "Đã hết hạn" when a scholarship is closed. */
export function scholarshipGroups({ open, closed }: ScholarshipList): ScholarshipGroup[] {
  return [
    { heading: "Đang nhận hồ sơ", scholarships: open, empty: "Hiện chưa có học bổng nào đang nhận hồ sơ." },
    { heading: "Đã hết hạn", scholarships: closed },
  ].filter((g) => g.scholarships.length || g.empty);
}
