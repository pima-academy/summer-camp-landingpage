// The scholarship snapshot contract (ADR 0008, spec #153): the Zod schema of the file the
// aggregator hands the website, `parseSnapshot` to check one, and `scholarshipList`, what
// /hoc-bong/ shows of it. The schema here is the contract's only definition. A plain module, so
// `node --test` imports it (scripts/scholarships.test.mjs); the page reads it through
// src/sections/hoc-bong/scholarships.ts.
import { z } from "astro/zod";

// ---- The schema -------------------------------------------------------------------------------

/** Any text of the snapshot: never empty. */
const text = z.string().min(1);

/** A calendar date, YYYY-MM-DD. */
const date = z.iso.date();

/**
 * An `https:` URL with a host. A pattern rather than `z.url()`, so the rule carries over to the
 * JSON Schema (`z.toJSONSchema` keeps a pattern, not a URL's protocol).
 */
const httpsUrl = z.string().regex(/^https:\/\/[^\s/?#]+(?:[/?#]\S*)?$/, "expected an https: URL");

/** One scholarship source: a website the aggregator reads scholarships from. */
const sourceSchema = z.strictObject({
  id: text,
  name: text,
  url: httpsUrl,
});

/** One post on a scholarship source about a scholarship. */
const announcementSchema = z.strictObject({
  kind: z.enum(["call", "update", "result"]),
  title: text,
  url: httpsUrl,
  /** The id of an entry of the snapshot's `sources`. */
  source: text,
  publishedAt: date,
});

/** One round of a funding programme that learners apply for. */
const scholarshipSchema = z.strictObject({
  /** Stable across runs. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** Names the round: "Học bổng Vallet 2026". */
  title: text,
  provider: text.optional(),
  /** Vietnam time; the latest one after an extension. */
  deadline: date.optional(),
  /** The source's words, never parsed into a number. */
  amount: text.optional(),
  /** One or two sentences. */
  eligibility: text.optional(),
  /** The only schools whose students may apply. */
  schools: z.array(text).min(1).optional(),
  /** Left out when both, or when the source does not say. */
  level: z.enum(["undergraduate", "graduate"]).optional(),
  announcements: z.array(announcementSchema),
}).superRefine((scholarship, ctx) => {
  const calls = scholarship.announcements.filter((a) => a.kind === "call").length;
  if (calls !== 1) {
    ctx.addIssue({
      code: "custom",
      path: ["announcements"],
      message: `needs exactly one announcement of kind "call", has ${calls}`,
    });
  }
});

/** Everything the aggregator hands the website in one run. */
export const snapshotSchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** ISO 8601 date-time with an offset. */
  generatedAt: z.iso.datetime({ offset: true }),
  sources: z.array(sourceSchema),
  scholarships: z.array(scholarshipSchema),
}).superRefine((snapshot, ctx) => {
  const duplicate = (path: (string | number)[], id: string) =>
    ctx.addIssue({ code: "custom", path, message: `"${id}" is the id of an earlier entry; ids are unique` });
  const sourceIds = new Set<string>();
  snapshot.sources.forEach(({ id }, i) => {
    if (sourceIds.has(id)) duplicate(["sources", i, "id"], id);
    sourceIds.add(id);
  });
  const scholarshipIds = new Set<string>();
  snapshot.scholarships.forEach(({ id, announcements }, i) => {
    if (scholarshipIds.has(id)) duplicate(["scholarships", i, "id"], id);
    scholarshipIds.add(id);
    announcements.forEach(({ source }, j) => {
      if (!sourceIds.has(source)) {
        ctx.addIssue({
          code: "custom",
          path: ["scholarships", i, "announcements", j, "source"],
          message: `"${source}" is not the id of an entry of sources`,
        });
      }
    });
  });
});

export type Snapshot = z.infer<typeof snapshotSchema>;
export type Scholarship = Snapshot["scholarships"][number];

/**
 * A valid snapshot from parsed JSON. When `json` breaks the contract, throws one error listing
 * every problem, each with its path and, inside a scholarship, that scholarship's id.
 */
export function parseSnapshot(json: unknown): Snapshot {
  const result = snapshotSchema.safeParse(json);
  if (result.success) return result.data;
  const problems = result.error.issues.map((issue) => `- ${where(json, issue.path)}: ${issue.message}`);
  throw new Error(`The scholarship snapshot breaks the contract (${problems.length} problems):\n${problems.join("\n")}`);
}

/** `scholarships[3].announcements[0].url (scholarship "amcham-2026")`; "(the snapshot)" at the top. */
function where(json: unknown, path: PropertyKey[]): string {
  const at = path.map((key, i) => (typeof key === "number" ? `[${key}]` : `${i ? "." : ""}${String(key)}`)).join("");
  const id = path[0] === "scholarships" && typeof path[1] === "number" ? scholarshipId(json, path[1]) : undefined;
  return `${at || "(the snapshot)"}${id ? ` (scholarship "${id}")` : ""}`;
}

/** The id of the `index`th scholarship of unchecked `json`, when it has a string one. */
function scholarshipId(json: unknown, index: number): string | undefined {
  const id = (json as { scholarships?: { id?: unknown }[] })?.scholarships?.[index]?.id;
  return typeof id === "string" ? id : undefined;
}

// ---- What the page shows ----------------------------------------------------------------------

/**
 * The page's view of a snapshot: when it was made (`updatedAt`) and its scholarships in two
 * groups, as of the calendar date of `generatedAt` in Vietnam time (never the build date, so
 * one snapshot always builds the same page). A scholarship is open when it has no deadline or
 * its deadline is on or after that date.
 *
 * - `updatedAt`: `generatedAt` in Vietnam time, "HH:mm, dd/mm/yyyy".
 * - `open`: nearest deadline first, those without a deadline last.
 * - `closed`: latest deadline first.
 *
 * Ties go by title.
 */
export function scholarshipList(snapshot: Snapshot) {
  const now = vietnamTime(snapshot.generatedAt);
  const today = now.toISOString().slice(0, 10);
  const isOpen = (s: Scholarship) => !s.deadline || s.deadline >= today;
  return {
    updatedAt: `${now.toISOString().slice(11, 16)}, ${dayMonthYear(today)}`,
    open: snapshot.scholarships.filter(isOpen).sort((a, b) => byDeadline(a, b) || byTitle(a, b)),
    closed: snapshot.scholarships.filter((s) => !isOpen(s)).sort((a, b) => byDeadline(b, a) || byTitle(a, b)),
  };
}

/** Earlier deadline first; no deadline after any deadline. */
function byDeadline(a: Scholarship, b: Scholarship): number {
  if (a.deadline === b.deadline) return 0;
  if (!a.deadline) return 1;
  if (!b.deadline) return -1;
  return a.deadline < b.deadline ? -1 : 1;
}

const byTitle = (a: Scholarship, b: Scholarship) => a.title.localeCompare(b.title, "vi");

/** Vietnam's offset from UTC, in milliseconds (UTC+7, no daylight saving). */
const VIETNAM_OFFSET = 7 * 60 * 60 * 1000;

/** A Date whose UTC fields read the wall-clock time in Vietnam at `dateTime`. */
const vietnamTime = (dateTime: string) => new Date(Date.parse(dateTime) + VIETNAM_OFFSET);

/** "2026-12-04" → "04/12/2026". */
export const dayMonthYear = (date: string) => date.split("-").reverse().join("/");
