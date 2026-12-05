// The scholarship calendar's arithmetic (GLOSSARY, ADR 0008): which days it covers, where a
// scholarship's bar lies on them and what its row says on a given day; what the same scholarship's
// row in the list below says of its deadlines, amounts and levels (`dueOf`, `amountsOf`, `levelsOf`); and
// the order of the open and the closed ones (`byNextDeadline`, `byLatestDeadline`). Pure and small, since it runs twice: at build time, as
// of the snapshot's date (src/lib/scholarship-snapshot.ts,
// src/sections/hoc-bong/ScholarshipCalendar.astro, ScholarshipList.astro), and in the visitor's
// browser, as of the real date (those sections' scripts). Tested by
// scripts/scholarship-calendar.test.mjs.
//
// Dates are YYYY-MM-DD strings, and `deadlines` the distinct ones a scholarship's listings state,
// earliest first (empty when none does). A place on the calendar is a number of days from its
// start: day 0 runs from 0 to 1, and the middle of it is 0.5.
import { addDays, dayMonth, dayMonthYear, daysBetween } from "./vietnam-date.ts";

/** The calendar covers whole weeks: no fewer than these. */
export const MIN_WEEKS = 5;

/** And no more: a deadline further away is written in its row, and its bar runs to the last day. */
export const MAX_WEEKS = 8;

/** A deadline at most this many days ahead is close: its stretch of the bar changes colour and the row counts down. */
export const SOON_DAYS = 3;

/** The calendar's first day: the Monday of `today`'s week. */
export const calendarStart = (today: string) => addDays(today, -((new Date(today).getUTCDay() + 6) % 7));

/**
 * How many days a calendar that starts on `start` covers: whole weeks through the week of
 * `latest`, the latest deadline of its scholarships (undefined when none states one), between
 * MIN_WEEKS and MAX_WEEKS.
 */
export function calendarDays(start: string, latest?: string): number {
  const weeks = latest ? Math.floor(daysBetween(start, latest) / 7) + 1 : MIN_WEEKS;
  return 7 * Math.min(Math.max(weeks, MIN_WEEKS), MAX_WEEKS);
}

/** Whether a scholarship still takes applications on `today`: no deadline is stated, or the latest is not over. */
export const isOpen = (deadlines: string[], today: string) => (deadlines.at(-1) ?? today) >= today;

/** What the order of the scholarships goes by. */
interface Dated {
  title: string;
  deadlines: string[];
}

const byTitle = (a: Dated, b: Dated) => a.title.localeCompare(b.title, "vi");

/** The order of the open scholarships on `today`: nearest deadline still ahead first, those without one last, ties by title. */
export const byNextDeadline = (today: string) => (a: Dated, b: Dated) => {
  const [nextA, nextB] = [a, b].map((s) => s.deadlines.find((d) => d >= today));
  if (nextA === nextB) return byTitle(a, b);
  if (!nextA) return 1;
  if (!nextB) return -1;
  return nextA < nextB ? -1 : 1;
};

/** The order of the closed scholarships: latest deadline first, ties by title. */
export const byLatestDeadline = (a: Dated, b: Dated) =>
  b.deadlines.at(-1)!.localeCompare(a.deadlines.at(-1)!) || byTitle(a, b);

/** Where `date` starts in a calendar of `days` days from `start`; undefined when it is not one of them. */
export function dayOf(date: string, start: string, days: number): number | undefined {
  const day = daysBetween(start, date);
  return day >= 0 && day < days ? day : undefined;
}

/** One stretch of a bar, up to a deadline. */
export interface Segment {
  /** Where it starts and ends, in days from the calendar's start. */
  from: number;
  to: number;
  /** The deadline it leads to. */
  deadline: string;
  /** Whether that deadline is a day of the calendar: the stretch then ends in a cap with the deadline's dot. */
  capped: boolean;
}

/**
 * Where a scholarship's bar lies in a calendar of `days` days from `start`; undefined without a deadline.
 *
 * - `segments`: one stretch per deadline, from the earliest call (`calledOn`) or the deadline
 *   before through the end of that deadline's day. One that ended before the calendar starts is
 *   left out; one whose deadline is after the last day runs to the end and is the last.
 * - `rounded`: the bar starts on a day of the calendar, not before it.
 */
export function barOf(calledOn: string, deadlines: string[], start: string, days: number) {
  if (!deadlines.length) return undefined;
  const place = (date: string, offset: number) => Math.min(Math.max(daysBetween(start, date) + offset, 0), days);
  // A call dated after the earliest deadline still gets that deadline's day.
  let from = Math.min(place(calledOn, 0), Math.max(place(deadlines[0], 1) - 1, 0));
  const segments: Segment[] = [];
  for (const deadline of deadlines) {
    const to = place(deadline, 1);
    if (to > from) segments.push({ from, to, deadline, capped: dayOf(deadline, start, days) !== undefined });
    from = Math.max(from, to);
  }
  return { segments, rounded: daysBetween(start, calledOn) >= 0 };
}

/** A deadline on `today`: already over, close (SOON_DAYS), or further ahead. */
export function deadlineState(deadline: string, today: string): "over" | "soon" | "ahead" {
  const left = daysBetween(today, deadline);
  return left < 0 ? "over" : left <= SOON_DAYS ? "soon" : "ahead";
}

/** The days left to a deadline, in words: lower case after its date, but for one that is close (SOON_DAYS). */
const countdownOf = (left: number) => (!left ? "Hạn cuối hôm nay" : `${left <= SOON_DAYS ? "Còn" : "còn"} ${left} ngày`);

/**
 * What a row says on `today`, in a calendar of `days` days from `start`. The deadlines already
 * over are left out; undefined when none is left.
 *
 * - `next`: the next deadline, "04/12"; with its year when it is after the calendar's last day.
 * - `countdown`: "còn 8 ngày"; "Còn 2 ngày" or "Hạn cuối hôm nay" once it is close (`soon`).
 * - `others`: the later deadlines, each another source's: "Nguồn khác: 09/12, 16/12"; "" when there is none.
 */
export function wordsOf(deadlines: string[], today: string, start: string, days: number) {
  const ahead = deadlines.filter((d) => d >= today);
  if (!ahead.length) return undefined;
  const day = (date: string) => (dayOf(date, start, days) === undefined ? dayMonthYear(date) : dayMonth(date));
  const left = daysBetween(today, ahead[0]);
  const soon = left <= SOON_DAYS;
  return {
    next: day(ahead[0]),
    countdown: countdownOf(left),
    soon,
    others: ahead.length > 1 ? `Nguồn khác: ${ahead.slice(1).map(day).join(", ")}` : "",
  };
}

/**
 * What a scholarship's row in the list says of its deadlines on `today`; undefined when its
 * listings state none.
 *
 * - `date`: the next deadline, or the latest one once every one is over.
 * - `state`: of that deadline (`deadlineState`).
 * - `countdown`: the calendar's words for the days left; "" once it is over.
 * - `others`: the other sources' deadlines, in full: those after `date`, or every earlier one once
 *   all are over: "Nguồn khác: 09/12/2026, 16/12/2026"; "" when there is none.
 */
export function dueOf(deadlines: string[], today: string) {
  if (!deadlines.length) return undefined;
  const ahead = deadlines.filter((d) => d >= today);
  const date = ahead[0] ?? deadlines.at(-1)!;
  const others = (ahead.length ? ahead : deadlines).filter((d) => d !== date);
  return {
    date,
    state: deadlineState(date, today),
    countdown: ahead.length ? countdownOf(daysBetween(today, date)) : "",
    others: others.length ? `Nguồn khác: ${others.map(dayMonthYear).join(", ")}` : "",
  };
}

/** The levels of study, as the list words them. */
export const LEVELS = { undergraduate: "Đại học", graduate: "Sau đại học" };
export type Level = keyof typeof LEVELS;
export const LEVEL_KEYS = Object.keys(LEVELS) as Level[];

/** What one source states of a scholarship, as far as its row in the list gives it. */
export interface ListingFacts {
  deadline?: string;
  amount?: string;
  level?: Level;
}

/**
 * The listings a scholarship's row in the list speaks of on `today`: those that are not over, or every
 * one once the scholarship is closed. In the order the row gives their deadlines (`dueOf`): first the
 * one whose deadline it gives first, then by deadline, those without one last.
 */
function listingsOn(listings: ListingFacts[], today: string): ListingFacts[] {
  const deadlines = listings.flatMap((l) => l.deadline ?? []).sort();
  const first = dueOf(deadlines, today)?.date;
  const left = isOpen(deadlines, today) ? listings.filter((l) => !l.deadline || l.deadline >= today) : listings;
  const place = (l: ListingFacts) => (l.deadline === first ? "" : (l.deadline ?? "9999"));
  return [...left].sort((a, b) => place(a).localeCompare(place(b)));
}

/**
 * The amounts a scholarship's row in the list gives on `today`, each once: the first beside the
 * deadline the row gives first, the others as "Nguồn khác: 5.000.000 VND" (`listingsOn`). When none of
 * those listings states one, the amounts of every listing; empty when none does.
 */
export function amountsOf(listings: ListingFacts[], today: string): string[] {
  const stated = (from: ListingFacts[]) => [...new Set(from.flatMap((l) => l.amount ?? []))];
  const now = stated(listingsOn(listings, today));
  return (now.length ? now : stated(listings)).map((amount, i) => (i ? `Nguồn khác: ${amount}` : amount));
}

/**
 * The levels a scholarship's row in the list is for on `today`, by the same listings (`listingsOn`).
 *
 * - `words`: every level they state, "Đại học, Sau đại học"; when they state none, those of every
 *   listing; "" when none does.
 * - `filter`: the levels the list's filter shows the row under: both when one of them states none.
 */
export function levelsOf(listings: ListingFacts[], today: string) {
  const now = listingsOn(listings, today);
  const stated = (from: ListingFacts[]) => LEVEL_KEYS.filter((key) => from.some((l) => l.level === key));
  const levels = stated(now);
  return {
    words: (levels.length ? levels : stated(listings)).map((key) => LEVELS[key]).join(", "),
    filter: now.every((l) => l.level) ? levels : LEVEL_KEYS,
  };
}

const WEEKDAYS = ["Chủ nhật", "thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy"];

/**
 * The line over the calendar on `today`, from the deadlines of each of its scholarships:
 * "3 học bổng đang nhận hồ sơ. Hạn nộp gần nhất: thứ Sáu, 04/12/2026." The second sentence is
 * left out when no deadline is ahead.
 */
export function summaryOf(scholarships: string[][], today: string): string {
  const nearest = scholarships.flatMap((deadlines) => deadlines.filter((d) => d >= today)).sort()[0];
  const count = `${scholarships.length} học bổng đang nhận hồ sơ.`;
  if (!nearest) return count;
  const weekday = WEEKDAYS[new Date(nearest).getUTCDay()];
  return `${count} Hạn nộp gần nhất: ${nearest === today ? "hôm nay, " : ""}${weekday}, ${dayMonthYear(nearest)}.`;
}
