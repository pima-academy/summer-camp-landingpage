// The scholarship snapshot contract (ADR 0008, spec #153): the Zod schema of the file the
// aggregator hands the website, `parseSnapshot` to check one, and `scholarshipList`, what
// /hoc-bong/ shows of it. The schema here is the contract's only definition. A plain module, so
// `node --test` imports it (scripts/scholarships.test.mjs, scripts/scholarship-snapshot-rules.test.mjs);
// the page reads it through src/sections/hoc-bong/scholarships.ts. Shape rules (https URLs,
// non-empty strings, formats) live in the schema so `z.toJSONSchema` carries them; rules across
// entries are refinements, which it drops.
import { z } from "astro/zod";
import { byLatestDeadline, byNextDeadline, isOpen } from "./scholarship-calendar.ts";
import { dayMonthYear, vietnamTime } from "./vietnam-date.ts";

// ---- The schema -------------------------------------------------------------------------------

/** Any text of the snapshot: never empty. */
const text = z.string().min(1);

/** The id of a source or a scholarship: lowercase letters, numbers and hyphens. */
const id = z.string().regex(/^[a-z0-9-]+$/);

/** A calendar date, YYYY-MM-DD. */
const date = z.iso.date();

/**
 * An `https:` URL with a host. A pattern rather than `z.url()`, so the rule carries over to the
 * JSON Schema (`z.toJSONSchema` keeps a pattern, not a URL's protocol).
 */
const httpsUrl = z.string().regex(/^https:\/\/[^\s/?#]+(?:[/?#]\S*)?$/, "expected an https: URL");

/** One scholarship source: a website the aggregator reads scholarships from. */
const sourceSchema = z.strictObject({
  id,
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

/**
 * Distinct values of `values`, at least one. JSON Schema has a word for distinct and Zod has none, so
 * the rule is a refinement here and `uniqueItems` there.
 */
const distinct = <T extends [string, ...string[]]>(values: T) =>
  z
    .array(z.enum(values))
    .min(1)
    .superRefine((given, ctx) =>
      given.forEach((value, i) => {
        if (given.indexOf(value) < i) ctx.addIssue({ code: "custom", path: [i], message: `"${value}" is given twice` });
      }),
    )
    .meta({ uniqueItems: true });

/** One scholarship as one scholarship source gives it: the facts that source states. */
const listingSchema = z.strictObject({
  /** The id of an entry of the snapshot's `sources`. */
  source: text,
  /** Vietnam time; the latest one after an extension. */
  deadline: date.optional(),
  /** The source's words, never parsed into a number. */
  amount: text.optional(),
  /** One or two sentences. */
  eligibility: text.optional(),
  /** The only schools whose students may apply; one school is written the same way in every listing. */
  schools: z.array(text).min(1).optional(),
  /** Left out when the source does not say. Until the aggregator writes `both`, left out for both levels too. */
  level: z.enum(["undergraduate", "graduate", "both"]).optional(),
  /** The study the scholarship is for, by where the learner studies; left out when the source does not say. */
  study: distinct(["in-vietnam", "degree-abroad", "short-abroad"]).optional(),
  /** Whether a learner has to be in hardship to apply; left out when the source does not state who may apply. */
  hardship: z.enum(["required", "partly", "not-required"]).optional(),
});

/** One round of a funding programme that learners apply for. */
const scholarshipSchema = z.strictObject({
  /** Stable across runs. */
  id,
  /** Names the round: "Học bổng Vallet 2026". */
  title: text,
  provider: text.optional(),
  /** One per source that called for the scholarship. */
  listings: z.array(listingSchema).min(1),
  announcements: z.array(announcementSchema),
}).superRefine((scholarship, ctx) => {
  // Listings and calls pair up by source, and an update needs the listing it changes.
  const listed = new Set<string>();
  scholarship.listings.forEach(({ source }, i) => {
    if (listed.has(source)) {
      ctx.addIssue({
        code: "custom",
        path: ["listings", i, "source"],
        message: `"${source}" is the source of an earlier listing; a scholarship has one listing per source`,
      });
      return;
    }
    listed.add(source);
    const calls = scholarship.announcements.filter((a) => a.kind === "call" && a.source === source).length;
    if (calls !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["listings", i],
        message: `needs exactly one announcement of kind "call" from "${source}", has ${calls}`,
      });
    }
  });
  scholarship.announcements.forEach(({ kind, source }, i) => {
    if (kind === "result" || listed.has(source)) return;
    ctx.addIssue({
      code: "custom",
      path: ["announcements", i, "source"],
      message: `"${source}" has no listing; the source of a call or an update needs one`,
    });
  });
});

/** Everything the aggregator hands the website in one run. */
export const snapshotSchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** ISO 8601 date-time with an offset. */
  generatedAt: z.iso.datetime({ offset: true }),
  sources: z.array(sourceSchema),
  scholarships: z.array(scholarshipSchema),
}).superRefine(
  // The rules across entries: unique ids, and sources that exist. They run even when the shape
  // is broken elsewhere (`when`), so one error lists every problem; the value may then be any
  // JSON, hence `entries` and `stringField` rather than the snapshot's types.
  (snapshot, ctx) => {
    const duplicate = (path: (string | number)[], id: string) =>
      ctx.addIssue({ code: "custom", path, message: `"${id}" is the id of an earlier entry; ids are unique` });
    const sources = field(snapshot, "sources");
    const sourceIds = new Set<string>();
    entries(sources).forEach((source, i) => {
      const id = stringField(source, "id");
      if (id === undefined) return;
      if (sourceIds.has(id)) duplicate(["sources", i, "id"], id);
      sourceIds.add(id);
    });
    const scholarshipIds = new Set<string>();
    entries(field(snapshot, "scholarships")).forEach((scholarship, i) => {
      const id = stringField(scholarship, "id");
      if (id !== undefined && scholarshipIds.has(id)) duplicate(["scholarships", i, "id"], id);
      if (id !== undefined) scholarshipIds.add(id);
      if (!Array.isArray(sources)) return;
      for (const list of ["listings", "announcements"]) {
        entries(field(scholarship, list)).forEach((entry, j) => {
          const source = stringField(entry, "source");
          if (source === undefined || sourceIds.has(source)) return;
          ctx.addIssue({
            code: "custom",
            path: ["scholarships", i, list, j, "source"],
            message: `"${source}" is not the id of an entry of sources`,
          });
        });
      }
    });
  },
  { when: () => true },
);

/** `value[key]` when `value` is an object, else undefined. */
function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>)[key] : undefined;
}

/** `value[key]` when it is a string. */
function stringField(value: unknown, key: string): string | undefined {
  const found = field(value, key);
  return typeof found === "string" ? found : undefined;
}

/** `value` when it is an array, else no entries. */
const entries = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export type Snapshot = z.infer<typeof snapshotSchema>;
export type Scholarship = Snapshot["scholarships"][number];
type Announcement = Scholarship["announcements"][number];

/**
 * A valid snapshot from parsed JSON. When `json` breaks the contract, throws one error listing
 * every problem, each with its path and, inside a scholarship, that scholarship's id.
 */
export function parseSnapshot(json: unknown): Snapshot {
  const result = snapshotSchema.safeParse(json);
  if (result.success) return result.data;
  const problems = result.error.issues.map((issue) => `- ${where(json, issue.path)}: ${issue.message}`);
  const count = problems.length === 1 ? "1 problem" : `${problems.length} problems`;
  throw new Error(`The scholarship snapshot breaks the contract (${count}):\n${problems.join("\n")}`);
}

/** `scholarships[3].announcements[0].url (scholarship "amcham-2026")`; "(the snapshot)" at the top. */
function where(json: unknown, path: PropertyKey[]): string {
  const at = path.map((key, i) => (typeof key === "number" ? `[${key}]` : `${i ? "." : ""}${String(key)}`)).join("");
  const [list, index] = path;
  const id =
    list === "scholarships" && typeof index === "number"
      ? stringField(entries(field(json, "scholarships"))[index], "id")
      : undefined;
  return `${at || "(the snapshot)"}${id ? ` (scholarship "${id}")` : ""}`;
}

// ---- What the page shows ----------------------------------------------------------------------

/**
 * The page's view of a snapshot: when it was made (`updatedAt`) and its scholarships in two
 * groups, as of the calendar date of `generatedAt` in Vietnam time (never the build date, so
 * one snapshot always builds the same page; a script in the browser then closes what has ended
 * since and puts the open ones in that day's order,
 * src/sections/hoc-bong/ScholarshipCalendar.astro). A scholarship is open when its listings state no
 * deadline or the latest one they state is on or after that date.
 *
 * - `today`: that date.
 * - `updatedAt`: `generatedAt` in Vietnam time, "HH:mm, dd/mm/yyyy".
 * - `open`: nearest deadline on or after that date first, those without a deadline last.
 * - `closed`: latest deadline first.
 *
 * Ties go by title. Each scholarship has:
 * - `calledOn`: the date of its earliest call.
 * - `deadlines`: the distinct ones its listings state, earliest first.
 * - `announcements`: all of them, calls first, then the others by `publishedAt` ascending.
 * - `listings`: by their call's date, then source id, each with its own source's announcements.
 * - `otherSources`: the sources with announcements but no listing, by their first announcement's
 *   date, then id, each with its announcements.
 *
 * Every `source` in it is the source's name and URL, in place of its id.
 */
export function scholarshipList(snapshot: Snapshot) {
  const now = vietnamTime(Date.parse(snapshot.generatedAt));
  const today = now.toISOString().slice(0, 10);
  const sources = new Map(snapshot.sources.map(({ id, name, url }) => [id, { name, url }]));
  const withSource = (a: Announcement) => ({ ...a, source: sources.get(a.source)! });
  const listed = (s: Scholarship) => {
    const callFirst = s.announcements.toSorted(
      (a, b) => Number(b.kind === "call") - Number(a.kind === "call") || a.publishedAt.localeCompare(b.publishedAt),
    );
    /** A source and its announcements of the scholarship: its call first, when it has one. */
    const sourceGroup = (sourceId: string) => ({
      sourceId,
      source: sources.get(sourceId)!,
      announcements: callFirst.filter((a) => a.source === sourceId).map(withSource),
    });
    const byFirstAnnouncement = (a: ReturnType<typeof sourceGroup>, b: ReturnType<typeof sourceGroup>) =>
      a.announcements[0].publishedAt.localeCompare(b.announcements[0].publishedAt) || a.sourceId.localeCompare(b.sourceId);
    const others = new Set(callFirst.map((a) => a.source).filter((id) => !s.listings.some((l) => l.source === id)));
    return {
      ...s,
      calledOn: callFirst[0].publishedAt,
      deadlines: deadlines(s),
      listings: s.listings.map((l) => ({ ...l, ...sourceGroup(l.source) })).sort(byFirstAnnouncement),
      otherSources: [...others].map(sourceGroup).sort(byFirstAnnouncement),
      announcements: callFirst.map(withSource),
    };
  };
  const scholarships = snapshot.scholarships.map(listed);
  return {
    today,
    updatedAt: `${now.toISOString().slice(11, 16)}, ${dayMonthYear(today)}`,
    open: scholarships.filter((s) => isOpen(s.deadlines, today)).sort(byNextDeadline(today)),
    closed: scholarships.filter((s) => !isOpen(s.deadlines, today)).sort(byLatestDeadline),
  };
}

/** A scholarship as `scholarshipList` hands it to the page. */
export type ListedScholarship = ReturnType<typeof scholarshipList>["open"][number];

/** The distinct deadlines the scholarship's listings state, earliest first. */
const deadlines = (s: Scholarship) => [...new Set(s.listings.flatMap((l) => l.deadline ?? []))].sort();
