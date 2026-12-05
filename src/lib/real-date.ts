// The real date in Vietnam for the scripts of /hoc-bong/ (ADR 0008), which bring the page from the
// snapshot's date to it: src/sections/hoc-bong/ScholarshipCalendar.astro, then ScholarshipList.astro. A
// page stays open for days in a phone's tab, so the date is looked at again for as long as it is. One
// module holds it for both scripts: the calendar and the list never stand at two dates. Browser only;
// tested by scripts/scholarship-calendar.test.mjs.
import { vietnamDate } from "./vietnam-date.ts";

type Bring = (today: string) => void;

/** The date the page stands at, and what brings its parts there, in the order they asked. */
let today = "";
const parts: Bring[] = [];

/** Never back to an earlier date: a clock set wrong must not reopen what has closed. */
function look() {
  const now = vietnamDate(Date.now());
  if (now <= today) return;
  today = now;
  for (const bring of parts) bring(today);
}

/**
 * Calls `bring` with today's date now, then with each later date on which the page is still open: when
 * the reader comes back to its tab, and within a minute of midnight while it is in view. Never with a
 * date before `snapshot`, the one the page was built as of.
 */
export function onEachDate(snapshot: string, bring: Bring) {
  if (!parts.length) {
    const now = vietnamDate(Date.now());
    today = now > snapshot ? now : snapshot;
    document.addEventListener("visibilitychange", look);
    setInterval(look, 60_000);
  }
  parts.push(bring);
  bring(today);
}
