// The scholarships /hoc-bong/ shows (src/pages/hoc-bong.astro, spec #153): `loadScholarships`
// reads the snapshot at build time and `scholarshipGroups` splits it into the page's two groups,
// with their headings. Plain TypeScript, so `node --test` imports it
// (scripts/scholarships.test.mjs). The contract itself is src/lib/scholarship-snapshot.ts.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseSnapshot, scholarshipList, type ListedScholarship } from "../../lib/scholarship-snapshot.ts";

export type ScholarshipList = ReturnType<typeof scholarshipList>;

/** The snapshot the build reads, relative to the repo root: the fixture (ADR 0008). */
const FIXTURE = "src/data/scholarship-fixture.json";

/** The page's view of the snapshot the build reads; throws when it cannot be read or parsed. */
export async function loadScholarships(): Promise<ScholarshipList> {
  const json = JSON.parse(await readFile(join(process.cwd(), FIXTURE), "utf8"));
  return scholarshipList(parseSnapshot(json));
}

export interface ScholarshipGroup {
  heading: string;
  scholarships: ListedScholarship[];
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
