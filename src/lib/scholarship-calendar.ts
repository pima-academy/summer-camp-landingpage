// The scholarship calendar's arithmetic (GLOSSARY, ADR 0008): which days it covers, where a
// scholarship's bar lies on them and what its label says on a given day. Pure and small, since it
// runs twice: at build time, as of the snapshot's date (src/lib/scholarship-snapshot.ts,
// src/sections/hoc-bong/ScholarshipCalendar.astro), and in the visitor's browser, as of the real
// date (that section's script). Tested by scripts/scholarship-calendar.test.mjs.
//
// Dates are YYYY-MM-DD strings, and `deadlines` the distinct ones a scholarship's listings state,
// earliest first (empty when none does). A column is a day of the calendar, from 1, so it is also
// the grid line the day starts at.
import { addDays, dayMonth, dayMonthYear, daysBetween } from "./vietnam-date.ts";

/** Five whole weeks, from a Monday. */
export const CALENDAR_DAYS = 35;

/** A deadline at most this many days ahead is close: the bar changes colour and the label counts down. */
export const SOON_DAYS = 3;

/** A label stands after its bar up to this column, where it fits beside it on a phone; past it, inside the bar. */
const LAST_COLUMN_WITH_LABEL_AFTER = 17;

/** The calendar's first day: the Monday of `today`'s week. */
export const calendarStart = (today: string) => addDays(today, -((new Date(today).getUTCDay() + 6) % 7));

/** Whether a scholarship still takes applications on `today`: no deadline is stated, or the latest is not over. */
export const isOpen = (deadlines: string[], today: string) => (deadlines.at(-1) ?? today) >= today;

/** The column of `date` in a calendar that starts on `start`; undefined when it is not one of its days. */
export function columnOf(date: string, start: string): number | undefined {
  const column = daysBetween(start, date) + 1;
  return column >= 1 && column <= CALENDAR_DAYS ? column : undefined;
}

/** A stretch of days as grid lines: from the start of column `from` to the start of column `to`. */
interface Stretch {
  from: number;
  to: number;
}

/**
 * Where a scholarship's bar lies in a calendar that starts on `start`; undefined without a deadline.
 *
 * - `full`: from its earliest call (`calledOn`) through its earliest deadline, every source taking applications.
 * - `partial`: after that through its latest deadline, only some sources still taking them.
 * - `marks`: the columns of the deadlines before the latest one.
 * - `beyond`: the latest deadline is after the calendar's last day.
 * - `label`: the stretch the label stands in, after the bar or, with `labelInside`, over its end.
 *
 * Everything outside the calendar is cut off; a stretch with no day in it is undefined.
 */
export function barOf(calledOn: string, deadlines: string[], start: string) {
  if (!deadlines.length) return undefined;
  const end = CALENDAR_DAYS + 1;
  const line = (date: string, offset: number) => Math.min(Math.max(daysBetween(start, date) + 1 + offset, 1), end);
  const stretch = (from: number, to: number): Stretch | undefined => (from < to ? { from, to } : undefined);
  const earliestEnd = line(deadlines[0], 1);
  const latestEnd = line(deadlines.at(-1)!, 1);
  const from = Math.min(line(calledOn, 0), Math.max(earliestEnd - 1, 1));
  const labelInside = latestEnd - 1 > LAST_COLUMN_WITH_LABEL_AFTER;
  return {
    full: stretch(from, earliestEnd),
    partial: stretch(earliestEnd, latestEnd),
    marks: deadlines.slice(0, -1).flatMap((d) => columnOf(d, start) ?? []),
    beyond: deadlines.at(-1)! > addDays(start, CALENDAR_DAYS - 1),
    label: labelInside ? { from, to: latestEnd } : { from: latestEnd, to: end },
    labelInside,
  };
}

/**
 * What a row says on `today`, and whether its next deadline is close (`soon`). The deadlines
 * already over are left out; the rest are the next one and, when there are several, the latest:
 * "04/12", "04/12 · còn 2 ngày", "02/12 (còn 1 ngày) – 04/12". A deadline after the last day of
 * the calendar, which starts on `start`, has its year.
 */
export function labelOf(deadlines: string[], today: string, start: string): { text: string; soon: boolean } {
  const ahead = deadlines.filter((d) => d >= today);
  if (!ahead.length) return { text: "Nguồn không ghi hạn nộp", soon: false };
  const day = (date: string) => (columnOf(date, start) ? dayMonth(date) : dayMonthYear(date));
  const left = daysBetween(today, ahead[0]);
  const soon = left <= SOON_DAYS;
  const countdown = left ? `còn ${left} ngày` : "hạn cuối hôm nay";
  const [next, latest] = [day(ahead[0]), day(ahead.at(-1)!)];
  if (ahead.length === 1) return { text: soon ? `${next} · ${countdown}` : next, soon };
  return { text: `${next}${soon ? ` (${left ? countdown : "hôm nay"})` : ""} – ${latest}`, soon };
}
