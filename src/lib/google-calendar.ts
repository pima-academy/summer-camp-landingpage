// The link that opens Google Calendar on a new event for a scholarship's deadline, filled in and
// left for the reader to save (ADR 0008). Used by src/sections/hoc-bong/ScholarshipCalendar.astro
// at build time. Google documents no such link; its parameters are described at
// https://github.com/InteractionDesignFoundation/add-event-to-calendar-docs/blob/main/services/google.md
import { addDays, dayMonthYear } from "./vietnam-date.ts";

/** What the event is made of: each listing with its deadline, its source and its call, which comes first. */
export interface EventScholarship {
  title: string;
  listings: {
    deadline?: string;
    source: { name: string };
    announcements: { url: string }[];
  }[];
}

/**
 * The link to an all-day event on `deadline`, one of the scholarship's. The event names every
 * source with that deadline and its call, then the later deadlines of the others, and leads back
 * to `page`, the scholarship's own address on the site: once saved it follows no extension.
 */
export function deadlineEventUrl({ title, listings }: EventScholarship, deadline: string, page: string): string {
  const due = listings.filter((l) => l.deadline === deadline);
  const later = listings
    .flatMap((l) => (l.deadline && l.deadline > deadline ? [{ deadline: l.deadline, source: l.source.name }] : []))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const details = [
    ...due.map((l) => `Hạn nộp theo ${l.source.name}.\nThông báo: ${l.announcements[0].url}`),
    ...(later.length ? [`Nguồn khác: ${later.map((l) => `${dayMonthYear(l.deadline)} (${l.source})`).join(", ")}`] : []),
    `Sự kiện này không tự cập nhật khi nguồn gia hạn. Xem hạn nộp mới nhất tại: ${page}`,
  ].join("\n\n");
  const day = (date: string) => date.replaceAll("-", "");
  // An all-day event ends on the day after its last one.
  const dates = `${day(deadline)}/${day(addDays(deadline, 1))}`;
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: `Hạn nộp: ${title}`, dates, details })}`;
}
