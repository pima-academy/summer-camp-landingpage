// The scholarship calendar's arithmetic (GLOSSARY, ADR 0008): which days it covers, where a
// scholarship's bar lies on them and what its row says on a given day. Pure and small, since it
// runs twice: at build time, as of the snapshot's date (src/lib/scholarship-snapshot.ts,
// src/sections/hoc-bong/ScholarshipCalendar.astro), and in the visitor's browser, as of the real
// date (that section's script). Tested by scripts/scholarship-calendar.test.mjs.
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
    countdown: !left ? "Hạn cuối hôm nay" : `${soon ? "Còn" : "còn"} ${left} ngày`,
    soon,
    others: ahead.length > 1 ? `Nguồn khác: ${ahead.slice(1).map(day).join(", ")}` : "",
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
