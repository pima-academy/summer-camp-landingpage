// The scholarship snapshot contract (ADR 0008, spec #153): the Zod schema of the file the
// aggregator hands the website, `parseSnapshot` to check one, and `scholarshipList`, what
// /hoc-bong/ shows of it. The schema here is the contract's only definition. A plain module, so
// `node --test` imports it (scripts/scholarships.test.mjs); the page reads it through
// src/sections/hoc-bong/scholarships.ts.
import { z } from "astro/zod";

// ---- The schema -------------------------------------------------------------------------------

/** A calendar date, YYYY-MM-DD. */
const date = z.iso.date();

/** One scholarship source: a website the aggregator reads scholarships from. */
const sourceSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  url: z.string(),
});

/** One post on a scholarship source about a scholarship. */
const announcementSchema = z.strictObject({
  kind: z.enum(["call", "update", "result"]),
  title: z.string(),
  url: z.string(),
  /** The id of an entry of the snapshot's `sources`. */
  source: z.string(),
  publishedAt: date,
});

/** One round of a funding programme that learners apply for. */
const scholarshipSchema = z.strictObject({
  /** Stable across runs. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** Names the round: "Học bổng Vallet 2026". */
  title: z.string(),
  provider: z.string().optional(),
  /** Vietnam time; the latest one after an extension. */
  deadline: date.optional(),
  /** The source's words, never parsed into a number. */
  amount: z.string().optional(),
  /** One or two sentences. */
  eligibility: z.string().optional(),
  /** The only schools whose students may apply. */
  schools: z.array(z.string()).optional(),
  /** Left out when both, or when the source does not say. */
  level: z.enum(["undergraduate", "graduate"]).optional(),
  announcements: z.array(announcementSchema),
});

/** Everything the aggregator hands the website in one run. */
export const snapshotSchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** ISO 8601 date-time with an offset. */
  generatedAt: z.iso.datetime({ offset: true }),
  sources: z.array(sourceSchema),
  scholarships: z.array(scholarshipSchema),
});

export type Snapshot = z.infer<typeof snapshotSchema>;
export type Scholarship = Snapshot["scholarships"][number];

/** A valid snapshot from parsed JSON; throws when `json` breaks the contract. */
export function parseSnapshot(json: unknown): Snapshot {
  return snapshotSchema.parse(json);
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
 * Ties go by title. In each scholarship the call comes first, then the other announcements by
 * `publishedAt` ascending, each carrying its source's name and URL in place of the source's id.
 */
export function scholarshipList(snapshot: Snapshot) {
  const now = vietnamTime(snapshot.generatedAt);
  const today = now.toISOString().slice(0, 10);
  const isOpen = (s: Scholarship) => !s.deadline || s.deadline >= today;
  const sources = new Map(snapshot.sources.map(({ id, name, url }) => [id, { name, url }]));
  const listed = (s: Scholarship) => ({
    ...s,
    announcements: s.announcements
      .toSorted((a, b) => Number(b.kind === "call") - Number(a.kind === "call") || a.publishedAt.localeCompare(b.publishedAt))
      .map((a) => ({ ...a, source: sources.get(a.source)! })),
  });
  return {
    updatedAt: `${now.toISOString().slice(11, 16)}, ${dayMonthYear(today)}`,
    open: snapshot.scholarships.filter(isOpen).sort((a, b) => byDeadline(a, b) || byTitle(a, b)).map(listed),
    closed: snapshot.scholarships.filter((s) => !isOpen(s)).sort((a, b) => byDeadline(b, a) || byTitle(a, b)).map(listed),
  };
}

/** A scholarship as `scholarshipList` hands it to the page. */
export type ListedScholarship = ReturnType<typeof scholarshipList>["open"][number];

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
