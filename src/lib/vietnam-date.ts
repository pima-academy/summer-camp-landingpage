// Calendar dates in Vietnam time, as YYYY-MM-DD strings. Nothing is imported here, so a script in
// the browser may use it: src/lib/scholarship-snapshot.ts (build), src/lib/scholarship-calendar.ts (build
// and browser) and src/lib/real-date.ts (browser) do.

/** Vietnam's offset from UTC, in milliseconds (UTC+7, no daylight saving). */
const VIETNAM_OFFSET = 7 * 60 * 60 * 1000;

/** A Date whose UTC fields read the wall-clock time in Vietnam at `instant` (ms since the epoch). */
export const vietnamTime = (instant: number) => new Date(instant + VIETNAM_OFFSET);

/** The calendar date in Vietnam at `instant` (ms since the epoch), whatever the machine's time zone. */
export const vietnamDate = (instant: number) => vietnamTime(instant).toISOString().slice(0, 10);

/** Days from `from` to `to`, negative when `to` is the earlier one. */
export const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/** The date `days` after `date`. */
export const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);

/** "2026-12-04" → "04/12/2026". */
export const dayMonthYear = (date: string) => date.split("-").reverse().join("/");

/** "2026-12-04" → "04/12". */
export const dayMonth = (date: string) => dayMonthYear(date).slice(0, 5);
