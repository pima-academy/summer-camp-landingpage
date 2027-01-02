// The filters of /hoc-bong/ (GLOSSARY, Scholarship filter): which there are (`FILTERS`), which of them a
// snapshot needs and with what options (`filtersFor`), whether a scholarship passes what the reader chose (`passes`),
// that choice in words (`chosenWords`), and the choice itself, which one module holds for the three sections' scripts
// (src/sections/hoc-bong/ScholarshipFilter.astro, ScholarshipCalendar.astro, ScholarshipList.astro): the
// calendar and the list always show the same scholarships. Tested by scripts/scholarship-filter.test.mjs.
//
// To add a filter, add an entry to FILTERS. When it goes by a fact ListingFacts lacks, add that fact there
// and to what a row of ScholarshipList hands the scripts (`data-listings`).
import { LEVEL_KEYS, LEVELS, levelKeysOf, listingsOn, STUDIES, STUDY_KEYS, type ListingFacts } from "./scholarship-calendar.ts";

/** One thing the reader can choose in a filter. */
export interface Option {
  value: string;
  label: string;
  /** A sentence that shows below the filters while this option of a row of buttons is chosen: what the reader could take it for. */
  note?: string;
}

/** One filter: of its options the reader chooses one, or "Tất cả". */
export interface Filter {
  /** Its key in a Choice. */
  name: string;
  /** What it goes by, as the page words it. */
  label: string;
  /** Its options, a row of buttons, or a menu. */
  options: Option[];
  /**
   * Whether its options are a menu: too many and too long for buttons, and one of them is the reader's
   * own (their school). Such a filter shows once a single listing states the fact: any other option
   * leaves that scholarship out.
   */
  menu?: boolean;
  /** The options one source's listing states; none when it does not say. */
  valuesOf: (listing: ListingFacts) => string[];
  /**
   * The options a listing that does not say passes: those the missing fact does not mislead a reader
   * about. "Tất cả" shows it whatever they are. They never count as stated (`filtersFor`).
   */
  unstated: string[];
}

/**
 * The schools of the "Trường đang học" menu: those whose student-affairs pages the aggregator reads all
 * year (its feed sources), whether or not a scholarship of the snapshot names them. A copy kept by hand
 * (ADR 0008): each is written as the aggregator's school list writes it (`src/school-list.ts` there), the
 * way the snapshot's `schools` do, and a school the aggregator starts to read is added here.
 */
export const SCHOOLS = [
  "Đại học Bách khoa Hà Nội",
  "Trường Đại học Bách khoa, Đại học Đà Nẵng",
  "Trường Đại học Bách khoa, ĐHQG-HCM",
  "Trường Đại học Công nghệ Thông tin, ĐHQG-HCM",
  "Trường Đại học Công nghệ, ĐHQGHN",
  "Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM",
  "Trường Đại học Quốc tế, ĐHQG-HCM",
];

/** The option of a reader whose school is none of SCHOOLS, and the value of every such school a listing names. */
export const OTHER_SCHOOL = "other";

/** What tells a school's name from the others': without the "Trường Đại học" nearly all of them start with. */
const ownName = (school: string) => school.replace(/^(Trường )?Đại học /, "");

/** The order of the schools in their menu, by the part of the name a reader looks for. */
const bySchool = (a: string, b: string) => ownName(a).localeCompare(ownName(b), "vi") || a.localeCompare(b, "vi");

/** The "Trường đang học" menu: the schools by name, then "Trường khác". */
const SCHOOL_OPTIONS: Option[] = [
  ...SCHOOLS.toSorted(bySchool).map((school) => ({ value: school, label: school })),
  { value: OTHER_SCHOOL, label: "Trường khác" },
];

/** The filters, what the reader comes for first: the study, then what the reader is asked for. */
export const FILTERS: Filter[] = [
  {
    name: "study",
    label: "Nơi học",
    options: STUDY_KEYS.map((key) => ({ value: key, label: STUDIES[key] })),
    valuesOf: ({ study }) => study ?? [],
    // Nothing tells where it is: under "Việt Nam" a reader would take it for one in Vietnam.
    unstated: [],
  },
  {
    name: "level",
    label: "Bậc học",
    options: LEVEL_KEYS.map((key) => ({ value: key, label: LEVELS[key] })),
    valuesOf: ({ level }) => levelKeysOf(level),
    // Open to both, as far as anyone knows; and snapshots from before `both` leave the level out for it.
    unstated: LEVEL_KEYS,
  },
  {
    // A listing that names no school is open to every school.
    // "Trường khác" stands for every school the menu lacks: it leaves out what is only for the menu's schools.
    name: "school",
    label: "Trường đang học",
    menu: true,
    options: SCHOOL_OPTIONS,
    valuesOf: ({ schools }) => [...new Set(schools?.map((school) => (SCHOOLS.includes(school) ? school : OTHER_SCHOOL)))],
    unstated: SCHOOL_OPTIONS.map(({ value }) => value),
  },
  {
    // "partly" has something for both: a part for learners in hardship and a part for the others.
    // The words speak of the scholarship, and the note says so again: a reader in hardship who takes "Có"
    // for a question about themselves misses every scholarship without the condition.
    name: "hardship",
    label: "Yêu cầu hoàn cảnh khó khăn",
    options: [
      {
        value: "required",
        label: "Có",
        note: "Bạn có hoàn cảnh khó khăn vẫn nộp được các học bổng không yêu cầu điều kiện này. Chọn “Tất cả” để xem đầy đủ.",
      },
      { value: "not-required", label: "Không" },
    ],
    valuesOf: ({ hardship }) => (hardship === "partly" ? ["required", "not-required"] : hardship ? [hardship] : []),
    // Only a source that says so asks for hardship. The unfolded row tells the reader that this one does not say.
    unstated: ["not-required"],
  },
];

/** The value chosen in each filter, by the filter's name; none or "" for all. */
export type Choice = Record<string, string>;

/**
 * The filters worth their room for these scholarships, each given as its listings: those that tell them
 * apart. Two options or more are stated, and not every source that states one states them all; of a
 * menu, one listing states an option.
 */
export function filtersFor(scholarships: ListingFacts[][]): Filter[] {
  const listings = scholarships.flat();
  return FILTERS.filter((filter) => {
    const stated = listings.map(filter.valuesOf).filter((values) => values.length);
    const values = new Set(stated.flat());
    return filter.menu ? stated.length > 0 : stated.some((of) => of.length < values.size);
  });
}
/**
 * Whether a scholarship passes `choice` on `today`. It goes by the listings its row in the list speaks of
 * that day (`listingsOn`): one of them has to pass every filter chosen, by stating the chosen value or, when it
 * does not say, by what the filter lets such a listing pass (`unstated`). Two listings that each pass another
 * filter are not enough: no source then offers what the reader seeks.
 */
export const passes = (listings: ListingFacts[], today: string, choice: Choice, filters = FILTERS): boolean =>
  listingsOn(listings, today).some((listing) =>
    filters.every(({ name, valuesOf, unstated }) => {
      const stated = valuesOf(listing);
      return !choice[name] || (stated.length ? stated : unstated).includes(choice[name]);
    }),
  );

/**
 * What the reader chose, as [the filter's label, the option's] in the filters' order: ["Nơi học",
 * "Việt Nam"]. None when nothing is chosen.
 */
export const chosenWords = (choice: Choice, filters = FILTERS): [label: string, option: string][] =>
  filters.flatMap(({ name, label, options }) => {
    const value = choice[name];
    const option = value && options.find((o) => o.value === value);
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
