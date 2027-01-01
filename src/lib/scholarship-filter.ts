// The filters of /hoc-bong/ (GLOSSARY, Scholarship filter): which there are (`FILTERS`), which of them a
// snapshot needs (`filtersFor`), whether a scholarship passes what the reader chose (`passes`), and
// the choice itself, which one module holds for the three sections' scripts
// (src/sections/hoc-bong/ScholarshipFilter.astro, ScholarshipCalendar.astro, ScholarshipList.astro): the
// calendar and the list always show the same scholarships. Tested by scripts/scholarship-filter.test.mjs.
//
// To add a filter, add an entry to FILTERS. When it goes by a fact ListingFacts lacks, add that fact there
// and to what a row of ScholarshipList hands the scripts (`data-listings`).
import { LEVEL_KEYS, LEVELS, listingsOn, type ListingFacts } from "./scholarship-calendar.ts";

/** One filter: a row of buttons, of which the reader presses one, or "Tất cả". */
export interface Filter {
  /** Its key in a Choice. */
  name: string;
  /** What it goes by, as the page words it. */
  label: string;
  options: { value: string; label: string }[];
  /** The values one source states of a scholarship; none when it does not say, which passes every option. */
  valuesOf: (listing: ListingFacts) => string[];
}

export const FILTERS: Filter[] = [
  {
    name: "level",
    label: "Bậc học",
    options: LEVEL_KEYS.map((key) => ({ value: key, label: LEVELS[key] })),
    valuesOf: ({ level }) => (level ? [level] : []),
  },
];

/** The value chosen in each filter, by the filter's name; none or "" for all. */
export type Choice = Record<string, string>;

/** The filters worth their room for these scholarships, each given as its listings: those with two options or more that a source states. */
export const filtersFor = (scholarships: ListingFacts[][]): Filter[] =>
  FILTERS.filter(({ options, valuesOf }) => {
    const stated = new Set(scholarships.flat().flatMap(valuesOf));
    return options.filter(({ value }) => stated.has(value)).length > 1;
  });

/**
 * Whether a scholarship passes `choice` on `today`. It goes by the listings its row in the list speaks of
 * that day (`listingsOn`): one of them has to pass every filter chosen, by stating the chosen value or not
 * saying. Two listings that each pass another filter are not enough: no source then offers what the reader seeks.
 */
export const passes = (listings: ListingFacts[], today: string, choice: Choice, filters = FILTERS): boolean =>
  listingsOn(listings, today).some((listing) =>
    filters.every(({ name, valuesOf }) => {
      const values = valuesOf(listing);
      return !choice[name] || !values.length || values.includes(choice[name]);
    }),
  );

// ---- What the reader chose, in the browser ------------------------------------------------------

let choice: Choice = {};
const parts: (() => void)[] = [];

/** The reader's choice now. */
export const chosen = (): Choice => choice;

/** Changes the choice, and brings every part of the page to it, in the order they asked. */
export function choose(next: Choice) {
  choice = next;
  for (const apply of parts) apply();
}

/** Calls `apply` after each later change of the choice. */
export const onChoice = (apply: () => void) => void parts.push(apply);
