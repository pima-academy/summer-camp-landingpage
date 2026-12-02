// The scholarships /hoc-bong/ shows (src/pages/hoc-bong.astro, spec #153): `loadScholarships`
// reads the snapshot at build time and `scholarshipGroups` splits it into the page's two groups,
// with their headings; `LEAD` is the page's lead and meta description. Plain TypeScript, so
// `node --test` imports it (scripts/scholarships.test.mjs, scripts/scholarships-input.test.mjs).
// The contract itself is src/lib/scholarship-snapshot.ts.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseSnapshot, scholarshipList, type ListedScholarship } from "../../lib/scholarship-snapshot.ts";

/** The page's view of a snapshot, as `scholarshipList` returns it. */
export type ListedScholarships =ReturnType<typeof scholarshipList>;

/** The page's one-sentence lead (Opening), which is also its meta description. */
export const LEAD =
  "Danh sách này tổng hợp học bổng từ trang web của các trường đại học và đơn vị cấp học bổng; thông báo của từng học bổng trên trang nguồn là thông tin chính thức.";

/** The snapshot the build reads when SCHOLARSHIPS is unset, relative to the repo root (ADR 0008). */
const FIXTURE = "src/data/scholarship-fixture.json";

/** An input that starts with a URL scheme ("https:", "http:", "file:"), not a file path. */
const URL_SCHEME = /^[a-z][a-z0-9+.-]+:/i;

/**
 * The page's view of the snapshot the build reads (ADR 0008, "One input, three uses"): the one
 * named by `input`, by default the environment variable SCHOLARSHIPS, either a file path relative
 * to the repo root or an https: URL fetched now; the fixture when it is unset. A file that cannot
 * be read, a fetch that fails, a URL that is not https:, invalid JSON or a snapshot that breaks the
 * contract throws one error naming the input and the reason, which fails the build. `fetchUrl`
 * stands in for `fetch` in tests.
 */
export async function loadScholarships(
  input = process.env.SCHOLARSHIPS,
  fetchUrl: typeof fetch = fetch,
): Promise<ListedScholarships> {
  const name = input ? `SCHOLARSHIPS=${input}` : FIXTURE;
  /** What `run` returns; an error it throws is restated under the input's name and `failure`. */
  async function attempt<T>(failure: string, run: () => T | Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (e) {
      throw new Error(`${name}: ${failure}: ${reason(e)}`, { cause: e });
    }
  }
  const text = await (input && URL_SCHEME.test(input)
    ? attempt("cannot fetch the URL", async () => {
        if (!/^https:/i.test(input)) throw new Error("only https: URLs are read");
        const response = await fetchUrl(input);
        if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
        return response.text();
      })
    : attempt("cannot read the file", () => readFile(resolve(process.cwd(), input || FIXTURE), "utf8")));
  const json = await attempt("not valid JSON", () => JSON.parse(text));
  return scholarshipList(await attempt("breaks the snapshot contract", () => parseSnapshot(json)));
}

/** An error's message, followed by its cause's: fetch says only "fetch failed" itself. */
function reason(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  return e.cause instanceof Error ? `${e.message}: ${e.cause.message}` : e.message;
}

export interface ScholarshipGroup {
  heading: string;
  scholarships: ListedScholarship[];
  /** The line shown instead of the list when the group is empty; a group without one is left out. */
  empty?: string;
}

/** "Đang nhận hồ sơ", always shown, then "Đã hết hạn" when a scholarship is closed. */
export function scholarshipGroups({ open, closed }: ListedScholarships): ScholarshipGroup[] {
  return [
    { heading: "Đang nhận hồ sơ", scholarships: open, empty: "Hiện chưa có học bổng nào đang nhận hồ sơ." },
    { heading: "Đã hết hạn", scholarships: closed },
  ].filter((g) => g.scholarships.length || g.empty);
}
