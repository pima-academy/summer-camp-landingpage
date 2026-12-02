// The scholarship calendar (ADR 0008): its arithmetic (src/lib/scholarship-calendar.ts, imported
// directly), and /hoc-bong/ as built from the fixture (snapshot of 1/12/2026), opened in Chromium on
// later dates. The browser tests need a fresh `npm run build`; skipped when dist/ is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { barOf, calendarStart, columnOf, isOpen, labelOf } from "../src/lib/scholarship-calendar.ts";
import { vietnamDate } from "../src/lib/vietnam-date.ts";
import { distSkip as skip, pagesInBrowser } from "./built-site.mjs";

// ---- The arithmetic ----------------------------------------------------------------------------

/** A Monday, and the calendar's last day is Sunday 3/1/2027. */
const START = "2026-11-30";

test("the calendar starts on the Monday of the week", () => {
  assert.equal(calendarStart("2026-11-30"), START);
  assert.equal(calendarStart("2026-12-02"), START);
  assert.equal(calendarStart("2026-12-06"), START);
  assert.equal(calendarStart("2026-12-07"), "2026-12-07");
});

test("today is the date in Vietnam: 17:00 UTC is already the next day", () => {
  assert.equal(vietnamDate(Date.parse("2026-12-01T16:59:59Z")), "2026-12-01");
  assert.equal(vietnamDate(Date.parse("2026-12-01T17:00:00Z")), "2026-12-02");
});

test("a scholarship is open through its latest deadline, and always when none is stated", () => {
  assert.equal(isOpen(["2026-12-01", "2026-12-04"], "2026-12-04"), true);
  assert.equal(isOpen(["2026-12-01", "2026-12-04"], "2026-12-05"), false);
  assert.equal(isOpen([], "2030-01-01"), true);
});

test("a date has a column only within the five weeks", () => {
  assert.deepEqual(
    ["2026-11-29", "2026-11-30", "2027-01-03", "2027-01-04"].map((d) => columnOf(d, START)),
    [undefined, 1, 35, undefined],
  );
});

test("a bar runs from the call through the deadline, its label after it", () => {
  assert.deepEqual(barOf("2026-12-01", ["2026-12-04"], START), {
    full: { from: 2, to: 6 },
    partial: undefined,
    marks: [],
    beyond: false,
    label: { from: 6, to: 36 },
    labelInside: false,
  });
});

test("a bar is cut at both ends of the calendar, its label inside", () => {
  assert.deepEqual(barOf("2026-08-11", ["2027-03-01"], START), {
    full: { from: 1, to: 36 },
    partial: undefined,
    marks: [],
    beyond: true,
    label: { from: 1, to: 36 },
    labelInside: true,
  });
  assert.equal(barOf("2026-08-11", ["2027-01-03"], START).beyond, false, "the last day is in it");
});

test("with several deadlines the bar is partial after the earliest, and marks all but the latest", () => {
  const bar = barOf("2026-11-01", ["2026-12-04", "2026-12-08", "2026-12-10"], START);
  assert.deepEqual([bar.full, bar.partial, bar.marks], [{ from: 1, to: 6 }, { from: 6, to: 12 }, [5, 9]]);
  // The earliest was over before the calendar starts.
  const late = barOf("2026-11-01", ["2026-11-20", "2026-12-04"], START);
  assert.deepEqual([late.full, late.partial, late.marks], [undefined, { from: 1, to: 6 }, []]);
});

test("without a deadline there is no bar", () => {
  assert.equal(barOf("2026-12-01", [], START), undefined);
});

test("a label counts down from three days before the next deadline", () => {
  const label = (today, ...deadlines) => Object.values(labelOf(deadlines, today, START));
  assert.deepEqual(label("2026-12-01", "2026-12-05"), ["05/12", false]);
  assert.deepEqual(label("2026-12-02", "2026-12-05"), ["05/12 · còn 3 ngày", true]);
  assert.deepEqual(label("2026-12-05", "2026-12-05"), ["05/12 · hạn cuối hôm nay", true]);
  assert.deepEqual(label("2026-12-01", "2027-03-01"), ["01/03/2027", false]);
  assert.deepEqual(label("2026-12-01"), ["Nguồn không ghi hạn nộp", false]);
});

test("a label of several deadlines gives the next and the latest, and drops those over", () => {
  const label = (today) => labelOf(["2026-12-05", "2026-12-09", "2026-12-20"], today, START).text;
  assert.equal(label("2026-12-01"), "05/12 – 20/12");
  assert.equal(label("2026-12-04"), "05/12 (còn 1 ngày) – 20/12");
  assert.equal(label("2026-12-05"), "05/12 (hôm nay) – 20/12");
  assert.equal(label("2026-12-10"), "20/12");
});

// ---- The page on a given day -------------------------------------------------------------------

const openPage = pagesInBrowser();

/** /hoc-bong/ (or `hash` on it) as a visitor sees it at `time`. */
const openAt = (time, { hash = "", ...options } = {}) =>
  openPage(`/hoc-bong/${hash}`, { width: 1440, setup: (page) => page.clock.setFixedTime(new Date(time)), ...options });

/** The calendar's rows as [title, label, soon], the day of its today line, and the titles of the list's two groups. */
const shown = (page) =>
  page.evaluate(() => {
    const titles = (group) => [...document.querySelectorAll(`[data-group=${group}] h3`)].map((h) => h.textContent);
    return {
      rows: [...document.querySelectorAll(".row")].map((r) => [
        r.querySelector(".name").textContent,
        r.querySelector("[data-label]").textContent,
        r.dataset.soon === "true",
      ]),
      today: [...document.querySelectorAll("[data-day][data-tone]")].map((d) => d.dataset.day),
      lines: [...document.querySelectorAll(".row .today")].filter((l) => !l.hidden).map((l) => l.style.gridColumnStart),
      open: titles("open"),
      closed: titles("closed"),
    };
  });

const DONG_HANH = "Học bổng Đồng Hành kỳ 49, năm học 2026-2027";
const GIAC_NGO = "Học bổng Báo Giác ngộ 2026";
const VPBANKER = "Học bổng Future VPBanker 2026";

test("on the snapshot's day the calendar shows every open scholarship, in the list's order", { skip }, async () => {
  const page = await openAt("2026-12-01T09:00:00+07:00");
  const { rows, today, lines, open, closed } = await shown(page);
  assert.deepEqual(rows, [
    [DONG_HANH, "04/12 · còn 3 ngày", true],
    [GIAC_NGO, "11/12", false],
    [VPBANKER, "Nguồn không ghi hạn nộp", false],
  ]);
  assert.deepEqual([today, lines], [["2026-12-01"], ["2", "2"]]);
  assert.deepEqual(open, rows.map(([title]) => title));
  assert.equal(closed.length, 7);
  await page.context().close();
});

test("days later the today line has moved and what ended has closed, in Vietnam's time", { skip }, async () => {
  // Still 4/12 in UTC, already 5/12 in Vietnam.
  const page = await openAt("2026-12-04T17:30:00Z");
  const { rows, today, lines, open, closed } = await shown(page);
  assert.deepEqual(rows.map(([title]) => title), [GIAC_NGO, VPBANKER]);
  assert.deepEqual([today, lines], [["2026-12-05"], ["6"]]);
  assert.deepEqual(open, [GIAC_NGO, VPBANKER]);
  assert.deepEqual(closed.slice(0, 2), [DONG_HANH, "Học bổng AmCham 2026"]);
  await page.context().close();
});

test("several that ended come latest deadline first; after the calendar's last day it has no today line", { skip }, async () => {
  const page = await openAt("2027-02-01T09:00:00+07:00");
  const { rows, today, lines, closed } = await shown(page);
  assert.deepEqual(rows.map(([title]) => title), [VPBANKER]);
  assert.deepEqual([today, lines], [[], []]);
  assert.deepEqual(closed.slice(0, 3), [GIAC_NGO, DONG_HANH, "Học bổng AmCham 2026"]);
  await page.context().close();
});

test("a clock before the snapshot's date changes nothing", { skip }, async () => {
  const page = await openAt("2026-10-01T09:00:00+07:00");
  assert.deepEqual((await shown(page)).today, ["2026-12-01"]);
  await page.context().close();
});

test("without JavaScript the page is as built", { skip }, async () => {
  const page = await openPage("/hoc-bong/", { width: 1440, javaScript: false });
  assert.equal(await page.locator(".row").count(), 3);
  assert.equal(await page.locator("[data-group=open] h3").count(), 3);
  await page.context().close();
});

test("a row leads to its card, and the address of a closed scholarship unfolds its group", { skip }, async () => {
  const page = await openAt("2026-12-01T09:00:00+07:00");
  await page.locator(".row", { hasText: GIAC_NGO }).click();
  assert.equal(await page.locator(".card:target h3").textContent(), GIAC_NGO);
  assert.equal(await page.locator("[data-group=closed]").getAttribute("open"), null, "closed ones stay folded");
  const id = await page.locator(".card", { hasText: "Học bổng AmCham 2026" }).getAttribute("id");
  await page.context().close();
  const direct = await openAt("2026-12-01T09:00:00+07:00", { hash: `#${id}` });
  assert.equal(await direct.locator(".card:target h3").isVisible(), true);
  assert.equal(await direct.locator(".card:target").evaluate((c) => c.getBoundingClientRect().top < innerHeight), true, "in view");
  await direct.context().close();
});

test("nothing scrolls sideways, and who may apply is folded until asked for", { skip }, async () => {
  for (const width of [390, 768, 1000, 1440]) {
    const page = await openAt("2026-12-01T09:00:00+07:00", { width });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${width} px`);
    const card = page.locator(".card", { hasText: DONG_HANH });
    const eligibility = card.getByText("Sinh viên năm thứ nhất và năm thứ hai");
    assert.equal(await eligibility.isVisible(), false);
    await card.getByText("Đối tượng").click();
    assert.equal(await eligibility.isVisible(), true);
    await page.context().close();
  }
});
