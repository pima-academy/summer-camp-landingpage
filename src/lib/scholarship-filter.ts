// The filters of /hoc-bong/ (GLOSSARY, Scholarship filter): which there are (`FILTERS`), which of them a
// snapshot needs and with what options (`filtersFor`), whether a scholarship passes what the reader chose (`passes`),
// that choice in words (`chosenWords`), and the choice itself, which one module holds for the three sections' scripts
// (src/sections/hoc-bong/ScholarshipFilter.astro, ScholarshipCalendar.astro, ScholarshipList.astro): the
// calendar and the list always show the same scholarships. Tested by scripts/scholarship-filter.test.mjs.
//
// To add a filter, add an entry to FILTERS. When it goes by a fact ListingFacts lacks, add that fact there
// and to what a row of ScholarshipList hands the scripts (`data-listings`).
import { LEVEL_KEYS, LEVELS, listingsOn, STUDIES, STUDY_KEYS, type ListingFacts } from "./scholarship-calendar.ts";

/** One thing the reader can choose in a filter. */
export interface Option {
  value: string;
  label: string;
}

/** One filter: of its options the reader chooses one, or "Tất cả". */
export interface Filter {
  /** Its key in a Choice. */
  name: string;
  /** What it goes by, as the page words it. */
  label: string;
  /** Its options, a row of buttons; or, for a fact with no fixed values, what makes them of the values the snapshot states, a menu. */
  options: Option[] | ((stated: string[]) => Option[]);
  /** The options one source's listing is for; none when it does not say, which passes every option. */
  valuesOf: (listing: ListingFacts) => string[];
}

/** A filter as the page shows it, its options known. */
export interface ShownFilter extends Filter {
  options: Option[];
  /** Whether its options are a menu: as many as the snapshot states, and as long. */
  menu: boolean;
}

/** What tells a school's name from the others': without the "Trường Đại học" nearly all of them start with. */
const ownName = (school: string) => school.replace(/^(Trường )?Đại học /, "");

/** The order of the schools in their menu, by the part of the name a reader looks for. */
const bySchool = (a: string, b: string) => ownName(a).localeCompare(ownName(b), "vi") || a.localeCompare(b, "vi");

/** The filters, what the reader comes for first: the study, then what the reader is asked for. */
export const FILTERS: Filter[] = [
  {
    name: "study",
    label: "Nơi học",
    options: STUDY_KEYS.map((key) => ({ value: key, label: STUDIES[key] })),
    valuesOf: ({ study }) => study ?? [],
  },
  {
    name: "level",
    label: "Bậc học",
    options: LEVEL_KEYS.map((key) => ({ value: key, label: LEVELS[key] })),
    valuesOf: ({ level }) => (level ? [level] : []),
  },
  {
    // A listing that names no school is open to every school, and passes like one that does not say.
    name: "school",
    label: "Trường đang học",
    options: (schools) => schools.toSorted(bySchool).map((school) => ({ value: school, label: school })),
    valuesOf: ({ schools }) => schools ?? [],
  },
  {
    // "partly" has something for both: a part for learners in hardship and a part for the others.
    name: "hardship",
    label: "Điều kiện hoàn cảnh",
    options: [
      { value: "required", label: "Khó khăn" },
      { value: "not-required", label: "Không yêu cầu" },
    ],
    valuesOf: ({ hardship }) => (hardship === "partly" ? ["required", "not-required"] : hardship ? [hardship] : []),
  },
];

/** The value chosen in each filter, by the filter's name; none or "" for all. */
export type Choice = Record<string, string>;

/**
 * The filters worth their room for these scholarships, each given as its listings: those that tell them
 * apart. Two options or more are stated, and not every source that states one states them all.
 */
export function filtersFor(scholarships: ListingFacts[][]): ShownFilter[] {
  const listings = scholarships.flat();
  return FILTERS.flatMap((filter) => {
    const stated = listings.map(filter.valuesOf).filter((values) => values.length);
    const values = [...new Set(stated.flat())];
    if (!stated.some((of) => of.length < values.length)) return [];
    const menu = typeof filter.options === "function";
    return [{ ...filter, menu, options: typeof filter.options === "function" ? filter.options(values) : filter.options }];
  });
}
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

/**
 * What the reader chose, as [the filter's label, the option's] in the filters' order: ["Nơi học",
 * "Việt Nam"]. None when nothing is chosen.
 */
export const chosenWords = (choice: Choice, filters = FILTERS): [label: string, option: string][] =>
  filters.flatMap(({ name, label, options }) => {
    const value = choice[name];
    const option = value && (typeof options === "function" ? options([value]) : options).find((o) => o.value === value);
    return option ? [[label, option.label] as [string, string]] : [];
  });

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
