// The scholarship calendar (ADR 0008): its arithmetic (src/lib/scholarship-calendar.ts, imported
// directly), and /hoc-bong/ as built from the fixture (snapshot of 1/12/2026), opened in Chromium on
// later dates. The browser tests run a few at a time, each in a page of its own; they need a fresh
// `npm run build`; skipped when dist/ is missing.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { amountOf, barOf, byLatestDeadline, byNextDeadline, calendarDays, calendarStart, dayOf, deadlineState, dueOf, isOpen, levelsOf, summaryOf, wordsOf } from "../src/lib/scholarship-calendar.ts";
import { deadlineEventUrl } from "../src/lib/google-calendar.ts";
import { vietnamDate } from "../src/lib/vietnam-date.ts";
import { distSkip as skip, pagesInBrowser } from "./built-site.mjs";

// ---- The link to Google Calendar ----------------------------------------------------------------

/** What Google Calendar reads from the link to the event for `deadline`. */
const eventOf = (listings, deadline) => {
  const scholarship = {
    title: "Học bổng A & B 2026",
    listings: listings.map(([name, deadline]) => ({ deadline, source: { name }, announcements: [{ url: `https://${name}.vn/call?a=1&b=2` }, { url: "https://update.vn" }] })),
  };
  const url = new URL(deadlineEventUrl(scholarship, deadline, "https://pimavn.com/hoc-bong/#a"));
  assert.equal(url.origin + url.pathname, "https://calendar.google.com/calendar/render");
  return Object.fromEntries(url.searchParams);
};
const STALE = "Sự kiện này không tự cập nhật khi nguồn gia hạn. Xem hạn nộp mới nhất tại: https://pimavn.com/hoc-bong/#a";

test("a deadline's event lasts its whole day, ends on the next one, and names its source and call", () => {
  assert.deepEqual(eventOf([["x", "2026-12-31"]], "2026-12-31"), {
    action: "TEMPLATE",
    text: "Hạn nộp: Học bổng A & B 2026",
    dates: "20261231/20270101",
    details: `Hạn nộp theo x.\nThông báo: https://x.vn/call?a=1&b=2\n\n${STALE}`,
  });
});

test("a deadline's event names every source that shares it and the later deadlines, not those over or unstated", () => {
  const listings = [["late", "2026-12-17"], ["x", "2026-12-14"], ["y", "2026-12-14"], ["none", undefined], ["mid", "2026-12-15"]];
  assert.equal(
    eventOf(listings, "2026-12-14").details,
    `Hạn nộp theo x.\nThông báo: https://x.vn/call?a=1&b=2\n\nHạn nộp theo y.\nThông báo: https://y.vn/call?a=1&b=2\n\nNguồn khác: 15/12/2026 (mid), 17/12/2026 (late)\n\n${STALE}`,
  );
  assert.equal(eventOf(listings, "2026-12-17").details, `Hạn nộp theo late.\nThông báo: https://late.vn/call?a=1&b=2\n\n${STALE}`);
});

// ---- The arithmetic ----------------------------------------------------------------------------

/** A Monday; five weeks from it end on Sunday 3/1/2027. */
const START = "2026-11-30";
const DAYS = 35;

test("the calendar starts on the Monday of the week", () => {
  assert.equal(calendarStart("2026-11-30"), START);
  assert.equal(calendarStart("2026-12-02"), START);
  assert.equal(calendarStart("2026-12-06"), START);
  assert.equal(calendarStart("2026-12-07"), "2026-12-07");
});

test("the calendar covers whole weeks through the latest deadline, five to eight of them", () => {
  assert.equal(calendarDays(START), 35, "no deadline");
  assert.equal(calendarDays(START, "2026-12-11"), 35);
  assert.equal(calendarDays(START, "2027-01-03"), 35, "the Sunday of the fifth week");
  assert.equal(calendarDays(START, "2027-01-04"), 42, "the Monday after");
  assert.equal(calendarDays(START, "2027-01-15"), 49);
  assert.equal(calendarDays(START, "2027-06-30"), 56, "no more than eight weeks");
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

test("a date has a place only among the calendar's days", () => {
  assert.deepEqual(
    ["2026-11-29", "2026-11-30", "2027-01-03", "2027-01-04"].map((d) => dayOf(d, START, DAYS)),
    [undefined, 0, 34, undefined],
  );
});

test("a bar runs from the call through the end of the deadline's day", () => {
  assert.deepEqual(barOf("2026-12-01", ["2026-12-04"], START, DAYS), {
    segments: [{ from: 1, to: 5, deadline: "2026-12-04", capped: true }],
    rounded: true,
  });
});

test("a bar is cut at both ends of the calendar, and has no cap past the last day", () => {
  assert.deepEqual(barOf("2026-08-11", ["2027-03-01"], START, DAYS), {
    segments: [{ from: 0, to: 35, deadline: "2027-03-01", capped: false }],
    rounded: false,
  });
  assert.equal(barOf("2026-08-11", ["2027-01-03"], START, DAYS).segments[0].capped, true, "the last day is in it");
});

test("with several deadlines the bar has a segment for each", () => {
  const segments = (calledOn, ...deadlines) => barOf(calledOn, deadlines, START, DAYS).segments.map((s) => [s.from, s.to, s.capped]);
  assert.deepEqual(segments("2026-11-01", "2026-12-04", "2026-12-08", "2026-12-10"), [[0, 5, true], [5, 9, true], [9, 11, true]]);
  assert.deepEqual(segments("2026-11-01", "2026-11-20", "2026-12-04"), [[0, 5, true]], "one over before the calendar starts is left out");
  assert.deepEqual(segments("2026-12-01", "2026-12-04", "2027-02-01", "2027-03-01"), [[1, 5, true], [5, 35, false]], "one past the last day ends the bar");
  assert.deepEqual(segments("2026-12-09", "2026-12-04"), [[4, 5, true]], "a call dated after the deadline still gets its day");
});

test("without a deadline there is no bar", () => {
  assert.equal(barOf("2026-12-01", [], START, DAYS), undefined);
});

test("a deadline is close from three days before it, and over the day after", () => {
  const states = ["2026-12-01", "2026-12-02", "2026-12-05", "2026-12-06"].map((today) => deadlineState("2026-12-05", today));
  assert.deepEqual(states, ["ahead", "soon", "soon", "over"]);
});

test("a row gives its next deadline and counts the days to it", () => {
  const words = (today, ...deadlines) => Object.values(wordsOf(deadlines, today, START, DAYS) ?? {});
  assert.deepEqual(words("2026-12-01", "2026-12-05"), ["05/12", "Còn 4 ngày", false, ""]);
  assert.deepEqual(words("2026-12-02", "2026-12-05"), ["05/12", "Còn 3 ngày", true, ""]);
  assert.deepEqual(words("2026-12-05", "2026-12-05"), ["05/12", "Hạn cuối hôm nay", true, ""]);
  assert.deepEqual(words("2026-12-01", "2027-03-01"), ["01/03/2027", "Còn 90 ngày", false, ""], "its year past the last day");
  assert.deepEqual(words("2026-12-01"), [], "no deadline");
});

test("a row of several deadlines lists the later ones as other sources', and drops those over", () => {
  const words = (today) => wordsOf(["2026-12-05", "2026-12-09", "2026-12-20"], today, START, DAYS);
  assert.deepEqual([words("2026-12-01").next, words("2026-12-01").others], ["05/12", "Nguồn khác: 09/12, 20/12"]);
  assert.deepEqual([words("2026-12-06").next, words("2026-12-06").others], ["09/12", "Nguồn khác: 20/12"]);
  assert.deepEqual([words("2026-12-10").next, words("2026-12-10").others], ["20/12", ""]);
  assert.equal(words("2026-12-21"), undefined);
});

test("the line over the calendar counts the open scholarships and names the nearest deadline", () => {
  const rows = [["2026-12-04"], ["2026-12-01", "2026-12-11"], []];
  assert.equal(summaryOf(rows, "2026-12-01"), "3 học bổng đang nhận hồ sơ. Hạn nộp gần nhất: hôm nay, thứ Ba, 01/12/2026.");
  assert.equal(summaryOf(rows, "2026-12-02"), "3 học bổng đang nhận hồ sơ. Hạn nộp gần nhất: thứ Sáu, 04/12/2026.");
  assert.equal(summaryOf([[]], "2026-12-02"), "1 học bổng đang nhận hồ sơ.");
});

test("a row of the list gives its next deadline in full with the calendar's countdown", () => {
  assert.equal(dueOf([], "2026-12-01"), undefined);
  assert.deepEqual(dueOf(["2026-12-11"], "2026-12-03"), { date: "2026-12-11", state: "ahead", countdown: "Còn 8 ngày" });
  assert.deepEqual(dueOf(["2026-12-04"], "2026-12-03"), { date: "2026-12-04", state: "soon", countdown: "Còn 1 ngày" });
  assert.equal(dueOf(["2026-12-04"], "2026-12-04").countdown, "Hạn cuối hôm nay");
  // One deadline is over: the next one leads, and the one over is left out.
  assert.deepEqual(dueOf(["2026-12-01", "2026-12-09", "2027-01-16"], "2026-12-03"), {
    date: "2026-12-09",
    state: "ahead",
    countdown: "Còn 6 ngày",
  });
});

test("once every deadline is over, a row of the list gives the latest one, without a countdown", () => {
  assert.deepEqual(dueOf(["2026-11-23"], "2026-12-01"), { date: "2026-11-23", state: "over", countdown: "" });
  assert.deepEqual(dueOf(["2026-11-02", "2026-11-04"], "2026-12-01"), {
    date: "2026-11-04",
    state: "over",
    countdown: "",
  });
});

test("a row of the list gives the amount of the source whose deadline it gives", () => {
  const listings = [
    { deadline: "2026-12-11", amount: "5 triệu" },
    { deadline: "2026-12-09", amount: "10 triệu" },
    { amount: "Toàn phần" },
  ];
  assert.equal(amountOf(listings, "2026-12-09"), "10 triệu");
  assert.equal(amountOf(listings, "2026-12-10"), "5 triệu", "the second source is over");
  assert.equal(amountOf(listings, "2026-12-12"), "5 triệu", "closed: the latest deadline's");
});

test("a row of the list gives another source's amount when the one whose deadline it gives states none", () => {
  assert.equal(amountOf([{ amount: "B" }, { amount: "A" }], "2026-12-01"), "B", "no deadline tells them apart: the first call's");
  assert.equal(amountOf([{ deadline: "2026-12-09" }, { deadline: "2026-12-11", amount: "A" }], "2026-12-01"), "A", "the next that states one");
  assert.equal(amountOf([{ deadline: "2026-12-09", amount: "A" }, { deadline: "2026-12-11" }], "2026-12-10"), "A", "only a source that is over states one");
  assert.equal(amountOf([{ deadline: "2026-12-09" }], "2026-12-01"), "");
});

test("a row of the list gives the levels of its sources that are not over, or of every source when those state none", () => {
  const levels = (today, ...listings) => levelsOf(listings.map(([deadline, level]) => ({ deadline, level })), today);
  const [U, G] = ["undergraduate", "graduate"];
  const both = [["2026-12-04", U], ["2026-12-12", G]];
  assert.equal(levels("2026-12-04", ...both), "Đại học, Sau đại học");
  assert.equal(levels("2026-12-05", ...both), "Sau đại học", "the undergraduate source is over");
  assert.equal(levels("2026-12-13", ...both), "Đại học, Sau đại học", "closed: every source's");
  assert.equal(levels("2026-12-05", ["2026-12-04", U], ["2026-12-12"]), "Đại học", "only a source that is over states one");
  assert.equal(levels("2026-12-01", [undefined, undefined]), "");
  assert.equal(levels("2026-12-01", ["2026-12-04", "both"]), "Đại học, Sau đại học");
  assert.equal(levels("2026-12-05", ["2026-12-04", "both"], ["2026-12-12", U]), "Đại học", "the source for both is over");
});

test("open scholarships are ordered by the deadline still ahead on the day, closed ones by their latest", () => {
  const all = [
    { title: "C", deadlines: [] },
    { title: "B", deadlines: ["2026-12-04", "2026-12-07"] },
    { title: "A", deadlines: ["2026-12-07"] },
    { title: "D", deadlines: ["2026-12-05"] },
  ];
  const titles = (order) => all.toSorted(order).map((s) => s.title).join("");
  assert.equal(titles(byNextDeadline("2026-12-04")), "BDAC");
  assert.equal(titles(byNextDeadline("2026-12-05")), "DABC", "B's first deadline is over; its next ties with A's");
  assert.equal(all.filter((s) => s.deadlines.length).sort(byLatestDeadline).map((s) => s.title).join(""), "ABD");
});

// ---- The page on a given day -------------------------------------------------------------------

describe("/hoc-bong/ in Chromium", { concurrency: 4 }, () => {

  const openPage = pagesInBrowser();

  /** /hoc-bong/ (or `hash` on it) as a visitor sees it at `time`. */
  const openAt = (time, { hash = "", ...options } = {}) =>
    openPage(`/hoc-bong/${hash}`, { width: 1440, setup: (page) => page.clock.setFixedTime(new Date(time)), ...options });

  /**
   * The calendar's rows as [title, deadlines' words, close], the line over it, the day whose number
   * is marked as today, where the line of today stands (days from the calendar's start; undefined
   * once it is gone), and the titles of the list's two groups.
   */
  const shown = (page) =>
    page.evaluate(() => {
      const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
      const titles = (group) => [...document.querySelectorAll(`[data-group=${group}] h3`)].map((h) => h.textContent);
      const chart = document.querySelector("[data-section=scholarship-calendar] [data-start]");
      return {
        rows: [...document.querySelectorAll(".row")].map((r) => [
          text(r.querySelector(".name")),
          text(r.querySelector(".due")),
          r.querySelector("[data-countdown]")?.dataset.soon === "true",
        ]),
        summary: text(document.querySelector("[data-summary]")),
        today: [...document.querySelectorAll("[data-day]")].filter((d) => d.querySelector("[data-tone]")).map((d) => d.dataset.day),
        line: chart.hasAttribute("data-after") ? undefined : chart.style.getPropertyValue("--calendar-today").trim(),
        open: titles("open"),
        closed: titles("closed"),
      };
    });

  const DONG_HANH = "Học bổng Đồng Hành kỳ 49, năm học 2026-2027";
  const GIAC_NGO = "Học bổng Báo Giác ngộ 2026";
  const VPBANKER = "Học bổng Future VPBanker 2026";

  test("on the snapshot's day the calendar shows every open scholarship, in the list's order", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const { rows, summary, today, line, open, closed } = await shown(page);
    assert.deepEqual(rows, [
      [DONG_HANH, "04/12 Còn 3 ngày", true],
      [GIAC_NGO, "11/12 Còn 10 ngày", false],
      [VPBANKER, "Chưa có thông tin hạn nộp", false],
    ]);
    assert.equal(summary, "3 học bổng đang nhận hồ sơ. Hạn nộp gần nhất: thứ Sáu, 04/12/2026.");
    assert.deepEqual([today, line], [["2026-12-01"], "1.5"]);
    assert.deepEqual(open, rows.map(([title]) => title));
    assert.equal(closed.length, 11);
    await page.context().close();
  });

  test("days later the today line has moved and what ended has closed, in Vietnam's time", { skip }, async () => {
    // Still 4/12 in UTC, already 5/12 in Vietnam.
    const page = await openAt("2026-12-04T17:30:00Z");
    const { rows, summary, today, line, open, closed } = await shown(page);
    assert.deepEqual(rows, [
      [GIAC_NGO, "11/12 Còn 6 ngày", false],
      [VPBANKER, "Chưa có thông tin hạn nộp", false],
    ]);
    assert.equal(summary, "2 học bổng đang nhận hồ sơ. Hạn nộp gần nhất: thứ Sáu, 11/12/2026.");
    assert.deepEqual([today, line], [["2026-12-05"], "5.5"]);
    assert.deepEqual(open, [GIAC_NGO, VPBANKER]);
    assert.deepEqual(closed.slice(0, 2), [DONG_HANH, "Học bổng AmCham 2026"]);
    await page.context().close();
  });

  test("several that ended come latest deadline first; after the calendar's last day it has no today line", { skip }, async () => {
    const page = await openAt("2027-02-01T09:00:00+07:00");
    const { rows, summary, today, line, closed } = await shown(page);
    assert.deepEqual(rows.map(([title]) => title), [VPBANKER]);
    assert.equal(summary, "1 học bổng đang nhận hồ sơ.");
    assert.deepEqual([today, line], [[], undefined]);
    assert.deepEqual(closed.slice(0, 3), [GIAC_NGO, DONG_HANH, "Học bổng AmCham 2026"]);
    await page.context().close();
  });

  /** The second source of openWithSecondDeadline, as a listing. */
  const SECOND = { deadline: "2026-12-12", amount: "5.000.000 VND", level: "graduate" };

  /**
   * /hoc-bong/ at `time`, with a second source (SECOND), due on 12/12, for the scholarship due on 4/12:
   * the fixture has no open scholarship with two deadlines.
   */
  const openWithSecondDeadline = (time) =>
    openAt(time, {
      setup: async (page) => {
        await page.clock.setFixedTime(new Date(time));
        await page.route("**/hoc-bong/", async (route) => {
          const response = await route.fetch();
          const body = (await response.text())
            .replaceAll('data-deadlines="2026-12-04"', 'data-deadlines="2026-12-04 2026-12-12"')
            .replace(/<span class="segment[^>]*data-deadline="2026-12-04"[^>]*><\/span>/, (s) => s.replace("2026-12-04", "2026-12-12") + s)
            .replace(/<a class="add"[^>]*data-event="2026-12-04"[\s\S]*?<\/a>/, (a) => a + a.replace('data-event="2026-12-04"', 'data-event="2026-12-12" hidden'))
            .replace(/(<li id="dong-hanh[^>]* data-listings=")([^"]*)\]"/, (_, before, first) => `${before}${first},${JSON.stringify(SECOND).replaceAll('"', "&quot;")}]"`);
          await route.fulfill({ response, body });
        });
      },
    });

  test("once the first of a scholarship's deadlines is over, it stands by its next one in the calendar and the list", { skip }, async () => {
    for (const [time, order] of [
      ["2026-12-04T09:00:00+07:00", [DONG_HANH, GIAC_NGO, VPBANKER]],
      ["2026-12-05T09:00:00+07:00", [GIAC_NGO, DONG_HANH, VPBANKER]],
    ]) {
      const page = await openWithSecondDeadline(time);
      const { rows, open } = await shown(page);
      assert.deepEqual(rows.map(([title]) => title), order, `${time}: the calendar`);
      assert.deepEqual(open, order, `${time}: the list`);
      await page.context().close();
    }
  });

  /** The links to Google Calendar in view, as [name, deadline], in the rows' order. */
  const events = (page) =>
    page.evaluate(() => [...document.querySelectorAll("[data-event]")].filter((a) => a.checkVisibility()).map((a) => [a.ariaLabel, a.dataset.event]));
  const ADD = "Thêm hạn nộp vào Google Calendar: ";

  test("a row with a deadline has one link to Google Calendar, for its next deadline on the day, the last day included", { skip }, async () => {
    for (const [time, expected] of [
      ["2026-12-04T09:00:00+07:00", [[ADD + DONG_HANH, "2026-12-04"], [ADD + GIAC_NGO, "2026-12-11"]]],
      ["2026-12-05T09:00:00+07:00", [[ADD + GIAC_NGO, "2026-12-11"], [ADD + DONG_HANH, "2026-12-12"]]],
    ]) {
      const page = await openWithSecondDeadline(time);
      assert.deepEqual(await events(page), expected, time);
      await page.context().close();
    }
  });

  test("the link to Google Calendar opens in a new tab, filled in, and leads back to the scholarship", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const link = page.getByRole("link", { name: ADD + GIAC_NGO });
    assert.equal(await link.getAttribute("target"), "_blank");
    const event = new URL(await link.getAttribute("href")).searchParams;
    assert.deepEqual([event.get("text"), event.get("dates")], [`Hạn nộp: ${GIAC_NGO}`, "20261211/20261212"]);
    assert.ok(event.get("details").endsWith("https://pimavn.com/hoc-bong/#bao-giac-ngo-2026"));
    await page.context().close();
  });

  /** Sets a page's clock to `time`, as if its tab had been left until then: the reader comes back to it. */
  const comeBack = async (page, time) => {
    await page.clock.setFixedTime(new Date(time));
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  };

  test("a page left open comes to the date of the day its reader returns, as if opened then", { skip }, async () => {
    for (const time of ["2026-12-05T09:00:00+07:00", "2026-12-12T09:00:00+07:00", "2027-02-01T09:00:00+07:00"]) {
      const [left, opened] = [await openAt("2026-12-01T09:00:00+07:00"), await openAt(time)];
      await comeBack(left, time);
      assert.deepEqual(await shown(left), await shown(opened), `${time}: the calendar and the order`);
      assert.deepEqual(await listed(left), await listed(opened), `${time}: the list`);
      const at = (page) => page.locator("[data-scroller]").evaluate((s) => new Promise((ok) => setTimeout(() => ok(s.scrollLeft), 100)));
      assert.equal(await at(left), await at(opened), `${time}: the week in view`);
      for (const page of [left, opened]) await page.context().close();
    }
  });

  test("a page in view over midnight comes to the new date by itself", { skip }, async () => {
    const page = await openAt("2026-12-04T23:59:00+07:00", {
      setup: async (page) => page.clock.install({ time: new Date("2026-12-04T23:59:00+07:00") }),
    });
    assert.deepEqual((await listed(page)).tabs, ["Đang nhận hồ sơ 3", "Đã hết hạn 11"]);
    await page.clock.runFor("02:00");
    assert.deepEqual((await shown(page)).today, ["2026-12-05"]);
    assert.deepEqual((await listed(page)).tabs, ["Đang nhận hồ sơ 2", "Đã hết hạn 12"]);
    await page.context().close();
  });

  test("on a later date the reader keeps the tab, the filter, the unfolded row and the week they chose", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    await page.getByRole("button", { name: "Xem tuần sau" }).click();
    await page.getByRole("button", { name: "Xem tuần sau" }).click();
    await page.getByRole("button", { name: "Đại học", exact: true }).click();
    await listRow(page, DONG_HANH).locator("summary").click();
    await page.getByRole("tab", { name: "Đã hết hạn" }).click();
    const at = () => page.locator("[data-scroller]").evaluate((s) => s.scrollLeft / document.querySelector("[data-day]").getBoundingClientRect().width);
    const before = await at();
    await comeBack(page, "2026-12-08T09:00:00+07:00");
    const { tabs, rows } = await listed(page);
    // The one that ended joins the closed ones in view, still unfolded; the filter counts on.
    assert.deepEqual(tabs, ["Đang nhận hồ sơ 2", "Đã hết hạn 9"]);
    assert.deepEqual(rows[0], [DONG_HANH, "04/12/2026"]);
    assert.equal(await listRow(page, DONG_HANH).locator("details").evaluate((d) => d.open), true);
    assert.equal(await page.getByRole("group", { name: "Bậc học" }).locator("[aria-pressed=true]").textContent().then((t) => t.trim()), "Đại học");
    assert.deepEqual([before, await at()], [14, 14]);
    await page.context().close();
  });

  test("once every scholarship of an open page is over, the calendar goes, and the button back to it", { skip }, async () => {
    const page = await openPage("/hoc-bong/", {
      width: 1440,
      setup: async (page) => {
        await page.clock.setFixedTime(new Date("2026-12-01T09:00:00+07:00"));
        // Without the scholarship that states no deadline, which never ends.
        await page.addInitScript(() =>
          new MutationObserver(() => document.querySelectorAll('.row[href="#future-vpbanker-2026"], li#future-vpbanker-2026').forEach((el) => (el.closest("li") ?? el).remove())).observe(document, { childList: true, subtree: true }),
        );
      },
    });
    const back = page.getByRole("link", { name: "Về lịch học bổng" });
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await back.waitFor();
    await comeBack(page, "2026-12-12T09:00:00+07:00");
    assert.equal(await page.locator("[data-section=scholarship-calendar]").isVisible(), false);
    assert.equal(await page.getByText("Hiện chưa có học bổng nào đang nhận hồ sơ.").isVisible(), true);
    assert.deepEqual((await listed(page)).tabs, ["Đang nhận hồ sơ 0", "Đã hết hạn 13"]);
    await page.waitForTimeout(200);
    assert.equal(await back.isVisible(), false);
    await page.context().close();
  });

  test("once the first of a scholarship's sources is over, its row in the list gives the next one's amount", { skip }, async () => {
    for (const [time, amount] of [
      ["2026-12-04T09:00:00+07:00", "Giá trị 10.000.000 VND"],
      ["2026-12-05T09:00:00+07:00", "Giá trị 5.000.000 VND"],
      ["2026-12-13T09:00:00+07:00", "Giá trị 5.000.000 VND"],
    ]) {
      const page = await openWithSecondDeadline(time);
      const cell = await listRow(page, DONG_HANH).locator(".fact").first().textContent();
      assert.equal(cell.replace(/\s+/g, " ").trim(), amount, time);
      await page.context().close();
    }
  });

  test("once a scholarship's only source for a level is over, its row and the filter no longer give it for that level", { skip }, async () => {
    for (const [time, level, shows] of [
      ["2026-12-04T09:00:00+07:00", "Bậc học Đại học, Sau đại học", [true, true]],
      ["2026-12-05T09:00:00+07:00", "Bậc học Sau đại học", [false, true]],
    ]) {
      const page = await openWithSecondDeadline(time);
      const row = listRow(page, DONG_HANH);
      assert.equal((await row.locator(".fact").nth(1).textContent()).replace(/\s+/g, " ").trim(), level, time);
      const seen = [];
      for (const name of ["Đại học", "Sau đại học"]) {
        await page.getByRole("button", { name, exact: true }).click();
        seen.push(await row.isVisible());
      }
      assert.deepEqual(seen, shows, time);
      await page.context().close();
    }
  });

  test("the bar up to a deadline that is over has the colour of the next deadline's", { skip }, async () => {
    const fills = [];
    for (const [time, state] of [
      ["2026-12-05T09:00:00+07:00", "ahead"],
      ["2026-12-10T09:00:00+07:00", "soon"],
    ]) {
      const page = await openWithSecondDeadline(time);
      const segments = await page
        .locator(".row", { hasText: DONG_HANH })
        .locator(".segment")
        .evaluateAll((all) => all.map((s) => [s.dataset.state, getComputedStyle(s).backgroundImage.match(/color\([^)]*\)|rgba?\([^)]*\)/g).join()]));
      assert.deepEqual(segments.map(([s]) => s), [state, "over"], time);
      assert.equal(segments[1][1], segments[0][1], `${time}: one colour`);
      fills.push(segments[1][1]);
      await page.context().close();
    }
    assert.notEqual(fills[0], fills[1], "green while the next deadline is far, orange once it is close");
  });

  test("a clock before the snapshot's date changes nothing", { skip }, async () => {
    const page = await openAt("2026-10-01T09:00:00+07:00");
    assert.deepEqual((await shown(page)).today, ["2026-12-01"]);
    await page.context().close();
  });

  test("without JavaScript the page is as built, and the list shows both groups, each under its name", { skip }, async () => {
    const page = await openPage("/hoc-bong/", { width: 1440, javaScript: false });
    assert.equal(await page.locator(".row").count(), 3);
    assert.equal(await page.locator("[data-group=open] h3").count(), 3);
    assert.equal(await page.locator(LIST).getByRole("tablist").isVisible(), false, "no tabs that cannot switch");
    for (const [group, name] of [["open", "Đang nhận hồ sơ"], ["closed", "Đã hết hạn"]]) {
      const panel = page.locator(`[data-panel=${group}]`);
      assert.equal(await panel.locator("h3").first().isVisible(), true, group);
      assert.equal(await panel.getByText(name, { exact: true }).isVisible(), true, name);
    }
    await page.context().close();
  });

  /** The scholarship list, and its row for the scholarship of a title. */
  const LIST = "[data-section=scholarship-list]";
  const listRow = (page, title) => page.locator(`${LIST} .rows > li`, { hasText: title });

  /** The list as shown: each tab as its name and number, and the rows in view as [title, deadline cell]. */
  const listed = (page) =>
    page.evaluate((list) => {
      const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
      return {
        tabs: [...document.querySelectorAll(`${list} [role=tab]`)].map(text),
        rows: [...document.querySelectorAll(`${list} .rows > li`)].filter((li) => li.checkVisibility()).map((li) => [text(li.querySelector("h3")), text(li.querySelector(".due"))]),
      };
    }, LIST);

  test("a row leads to its row in the list, unfolded, and the address of a closed scholarship shows its tab", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    await page.locator(".row", { hasText: GIAC_NGO }).click();
    await page.locator(`${LIST} li:target details[open]`).waitFor();
    assert.equal(await page.locator(`${LIST} li:target h3`).textContent(), GIAC_NGO);
    assert.equal(await page.locator("[data-panel=closed]").isVisible(), false, "the closed ones stay behind their tab");
    const id = await listRow(page, "Học bổng AmCham 2026").getAttribute("id");
    await page.context().close();
    const direct = await openAt("2026-12-01T09:00:00+07:00", { hash: `#${id}` });
    assert.equal(await direct.locator(`${LIST} li:target h3`).isVisible(), true);
    assert.equal(await direct.locator(`${LIST} li:target`).evaluate((row) => row.getBoundingClientRect().top < innerHeight), true, "in view");
    assert.equal(await direct.getByRole("tab", { selected: true }).textContent().then((t) => t.replace(/\s+/g, " ").trim()), "Đã hết hạn 11");
    await direct.context().close();
  });

  test("a row chosen again leads to its row in the list again, whatever hid or folded it since", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const row = page.locator(".row", { hasText: DONG_HANH });
    const details = listRow(page, DONG_HANH).locator("details");
    const hiddenBy = {
      "the other tab": () => page.getByRole("tab", { name: "Đã hết hạn" }).click(),
      "folded by hand": () => details.locator("summary").click(),
    };
    await row.click();
    await details.locator("xpath=self::*[@open]").waitFor();
    for (const [how, hide] of Object.entries(hiddenBy)) {
      await hide();
      assert.equal(await details.evaluate((d) => d.open && d.checkVisibility()), false, `${how}: out of view`);
      // The address already names the row, so the browser reports no change of it.
      await row.click();
      assert.equal(await details.evaluate((d) => d.open && d.checkVisibility()), true, how);
    }
    await page.context().close();
  });

  test("the address of a scholarship clears the filters only when they hide it", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const pressed = () => page.getByRole("group", { name: "Bậc học" }).locator("[aria-pressed=true]").textContent().then((t) => t.trim());
    await page.getByRole("button", { name: "Sau đại học", exact: true }).click();
    for (const [title, level] of [[GIAC_NGO, "Sau đại học"], [DONG_HANH, "Tất cả"]]) {
      const id = await listRow(page, title).getAttribute("id");
      await page.evaluate((id) => (location.hash = id), id);
      await page.locator(`${LIST} li:target details[open]`, { hasText: title }).waitFor();
      assert.equal(await pressed(), level, title);
    }
    assert.deepEqual(await onCalendar(page), [DONG_HANH, GIAC_NGO, VPBANKER], "the calendar's rows are back too");
    await page.context().close();
  });

  test("a button in the window's corner leads from the list back to the calendar, and is away until the calendar's middle has passed", { skip }, async () => {
    for (const width of [390, 1440]) {
      const page = await openAt("2026-12-01T09:00:00+07:00", { width });
      const back = page.getByRole("link", { name: "Về lịch học bổng" });
      // A list longer than the window: at the end of a short one the button rests above the footer.
      await page.evaluate(() => {
        const rows = document.querySelector("[data-group=open] ul");
        const last = rows.lastElementChild;
        for (let i = 0; i < 12; i++) rows.append(Object.assign(last.cloneNode(true), { id: "" }));
      });
      const row = page.locator(".row", { hasText: GIAC_NGO });
      assert.equal(await back.isVisible(), false, `${width} px: away at the top of the page`);
      // Twice: the same row can be chosen again after coming back.
      for (let i = 0; i < 2; i++) {
        await row.click();
        await back.waitFor();
        const corner = await back.evaluate((el) => {
          const { right, bottom } = el.getBoundingClientRect();
          return [innerWidth - right, innerHeight - bottom];
        });
        assert.ok(corner.every((gap) => gap >= 0 && gap <= 24), `${width} px: in the corner (${corner})`);
        await back.click();
        await back.waitFor({ state: "hidden" });
        await page.waitForFunction(() => {
          const { top } = document.querySelector("#lich-hoc-bong").getBoundingClientRect();
          return top >= document.querySelector("header").getBoundingClientRect().bottom && top < 120;
        });
      }
      await page.context().close();
    }
    // Over a long calendar it shows from the middle on, with the list still far below.
    for (const width of [390, 1440]) {
      const page = await openAt("2026-12-01T09:00:00+07:00", { width });
      await lengthen(page);
      const back = page.getByRole("link", { name: "Về lịch học bổng" });
      /** Scrolls the calendar's middle to `y` px below the nav. */
      const middleAt = (y) =>
        page.evaluate((y) => {
          const { top, height } = document.querySelector("[data-section=scholarship-calendar]").getBoundingClientRect();
          scrollBy({ top: top + height / 2 - document.querySelector("header").offsetHeight - y, behavior: "instant" });
        }, y);
      await middleAt(-40);
      await back.waitFor();
      const at = await back.evaluate((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect();
        return { gaps: [innerWidth - right, innerHeight - bottom], onTop: el.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2)) };
      });
      assert.ok(at.gaps.every((gap) => gap >= 0 && gap <= 24), `${width} px: in the corner over the calendar (${at.gaps})`);
      assert.equal(at.onTop, true, `${width} px: over the calendar's rows`);
      await middleAt(40);
      await back.waitFor({ state: "hidden" });
      await page.context().close();
    }
    const bare = await openAt("2026-12-01T09:00:00+07:00", { javaScript: false });
    assert.equal(await bare.getByRole("link", { name: "Về lịch học bổng" }).isVisible(), true, "without JavaScript too");
    await bare.context().close();
  });

  test("the list's tabs show one group each, by a click or the arrow keys", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const { tabs, rows } = await listed(page);
    assert.deepEqual(tabs, ["Đang nhận hồ sơ 3", "Đã hết hạn 11"]);
    assert.deepEqual(rows, [
      [DONG_HANH, "04/12/2026 Còn 3 ngày"],
      [GIAC_NGO, "11/12/2026 Còn 10 ngày"],
      [VPBANKER, "Chưa có thông tin"],
    ]);
    await page.getByRole("tab", { name: "Đã hết hạn" }).click();
    const closed = (await listed(page)).rows;
    assert.deepEqual([closed.length, closed[0]], [11, ["Học bổng AmCham 2026", "23/11/2026 Xem thêm 1 nguồn khác"]]);
    await page.keyboard.press("ArrowLeft");
    assert.equal(await page.getByRole("tab", { name: "Đang nhận hồ sơ" }).evaluate((tab) => tab === document.activeElement), true);
    assert.equal((await listed(page)).rows.length, 3);
    // With a modifier the keys are the browser's: Alt and the left arrow go back a page.
    await page.keyboard.press("Alt+ArrowRight");
    assert.equal((await listed(page)).rows.length, 3, "Alt and an arrow leave the tabs alone");
    await page.context().close();
  });

  test("days later the list counts down from the real date, and what ended stands under the closed tab with the same call button", { skip }, async () => {
    // Still 4/12 in UTC, already 5/12 in Vietnam.
    const page = await openAt("2026-12-04T17:30:00Z");
    const { tabs, rows } = await listed(page);
    assert.deepEqual(tabs, ["Đang nhận hồ sơ 2", "Đã hết hạn 12"]);
    assert.deepEqual(rows, [
      [GIAC_NGO, "11/12/2026 Còn 6 ngày"],
      [VPBANKER, "Chưa có thông tin"],
    ]);
    await page.getByRole("tab", { name: "Đã hết hạn" }).click();
    assert.deepEqual((await listed(page)).rows[0], [DONG_HANH, "04/12/2026"]);
    const ended = listRow(page, DONG_HANH);
    await ended.locator("summary").click();
    const calls = ended.getByRole("link", { name: /^Xem thông báo/ });
    assert.equal(await calls.count(), 1, "one call in view");
    assert.equal(await calls.getAttribute("data-variant"), "primary", "the button an open one has");
    await page.context().close();
  });

  /** /hoc-bong/ at `time` as openAt gives it, but while its fonts are still on their way; `finish` lets them come and waits for the page. */
  const openLoading = async (time, options = {}) => {
    const started = Promise.withResolvers();
    const fonts = Promise.withResolvers();
    const opened = openAt(time, {
      ...options,
      setup: async (page) => {
        await page.clock.setFixedTime(new Date(time));
        await page.route("**/*.woff2", async (route) => {
          await fonts.promise;
          await route.continue();
        });
        // Every module script has run by then.
        page.once("domcontentloaded", () => started.resolve(page));
      },
    });
    const page = await started.promise;
    const finish = async () => {
      fonts.resolve();
      await opened;
    };
    return { page, finish };
  };

  test("the list is at the real date as soon as the calendar is, not once the page has loaded", { skip }, async () => {
    const { page, finish } = await openLoading("2026-12-05T09:00:00+07:00");
    const { tabs, rows } = await listed(page);
    assert.deepEqual(tabs, ["Đang nhận hồ sơ 2", "Đã hết hạn 12"]);
    assert.deepEqual(rows[0], [GIAC_NGO, "11/12/2026 Còn 6 ngày"]);
    await finish();
    await page.context().close();
  });

  test("the address's row comes into view again once the page has loaded, unless the reader has moved on by then", { skip }, async () => {
    const hash = "#bao-giac-ngo-2026";
    const seen = (page) => page.evaluate((hash) => ({ y: Math.round(scrollY), open: document.querySelector(hash).querySelector("details").open, tab: document.querySelector("[role=tab][aria-selected=true]").dataset.tab }), hash);
    for (const width of [390, 1440]) {
      const still = await openLoading("2026-12-01T09:00:00+07:00", { width, hash });
      assert.equal((await seen(still.page)).open, true, `${width} px: unfolded while loading`);
      // As fonts of other widths do: the calendar above grows.
      await still.page.evaluate(() => (document.querySelector("[data-section=scholarship-calendar]").style.paddingTop = "300px"));
      await still.finish();
      const top = await still.page.locator(hash).evaluate((row) => row.getBoundingClientRect().top);
      assert.ok(top >= 0 && top < 900, `${width} px: in view (${top})`);
      await still.page.context().close();

      const moved = await openLoading("2026-12-01T09:00:00+07:00", { width, hash });
      await moved.page.locator("[data-tab=closed]").click();
      await moved.page.mouse.wheel(0, -5000);
      await moved.page.waitForFunction(() => scrollY === 0);
      await moved.finish();
      assert.deepEqual(await seen(moved.page), { y: 0, open: true, tab: "closed" }, `${width} px: where the reader went`);
      await moved.page.context().close();
    }
  });

  test("the list's filter keeps the rows of one level, those that state none among them, and the tabs count what is left", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    await page.getByRole("button", { name: "Sau đại học", exact: true }).click();
    const { tabs, rows } = await listed(page);
    assert.deepEqual(tabs, ["Đang nhận hồ sơ 1", "Đã hết hạn 5"]);
    assert.deepEqual(rows.map(([title]) => title), [GIAC_NGO]);
    await page.getByRole("group", { name: "Bậc học" }).getByRole("button", { name: "Tất cả" }).click();
    assert.deepEqual((await listed(page)).tabs, ["Đang nhận hồ sơ 3", "Đã hết hạn 11"]);
    await page.context().close();
  });

  /** The titles of the calendar's rows in view. */
  const onCalendar = (page) =>
    page.locator("[data-section=scholarship-calendar] .row").evaluateAll((rows) =>
      rows.filter((r) => r.checkVisibility()).map((r) => r.querySelector(".name").textContent.replace(/\s+/g, " ").trim()),
    );

  test("the filter stands above the calendar, and keeps the calendar's rows and the line over them to its level", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const filter = page.locator("[data-section=scholarship-filter]");
    const top = (l) => l.evaluate((el) => el.getBoundingClientRect().top);
    assert.ok((await top(filter.getByRole("group", { name: "Bậc học" }))) < (await top(page.locator("#lich-hoc-bong"))), "above the calendar");
    assert.deepEqual(await onCalendar(page), [DONG_HANH, GIAC_NGO, VPBANKER]);
    await filter.getByRole("button", { name: "Sau đại học", exact: true }).click();
    assert.deepEqual(await onCalendar(page), [GIAC_NGO]);
    assert.equal(
      (await page.locator("[data-summary]").textContent()).trim(),
      "1 học bổng đang nhận hồ sơ. Hạn nộp gần nhất: thứ Sáu, 11/12/2026.",
    );
    await filter.getByRole("group", { name: "Bậc học" }).getByRole("button", { name: "Tất cả" }).click();
    assert.deepEqual(await onCalendar(page), [DONG_HANH, GIAC_NGO, VPBANKER]);
    await page.context().close();
  });

  test("the kind of study, the school and hardship each keep their scholarships in the calendar and the list, and all hold at once", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const filter = page.locator("[data-section=scholarship-filter]");
    const press = (group, name) => filter.getByRole("group", { name: group }).getByRole("button", { name, exact: true }).click();
    const school = filter.getByRole("combobox", { name: "Trường đang học" });
    /** The calendar's rows and the closed tab's number. */
    const left = async () => [await onCalendar(page), (await listed(page)).tabs[1]];
    await press("Nơi học", "Nước ngoài, toàn khóa");
    assert.deepEqual(await left(), [[], "Đã hết hạn 1"], "Sunwah, without Power On, which does not say where");
    await press("Nơi học", "Việt Nam");
    assert.deepEqual(await left(), [[DONG_HANH, GIAC_NGO, VPBANKER], "Đã hết hạn 8"]);
    await school.selectOption("Trường Đại học Bách khoa, ĐHQG-HCM");
    assert.deepEqual(await left(), [[GIAC_NGO, VPBANKER], "Đã hết hạn 7"], "without those only for another school");
    // The menu is the schools whose pages the aggregator reads, one the snapshot never names among them, then "Trường khác".
    const menu = await school.locator("option").allTextContents().then((all) => all.map((t) => t.trim()));
    assert.deepEqual([menu.length, menu[0], menu.at(-1)], [9, "Tất cả", "Trường khác"]);
    assert.ok(menu.includes("Trường Đại học Bách khoa, Đại học Đà Nẵng"));
    await school.selectOption("Trường khác");
    assert.deepEqual(await left(), [[GIAC_NGO, VPBANKER], "Đã hết hạn 7"], "without Đồng Hành and Chắp cánh ước mơ, only for a school of the menu");
    await school.selectOption("Trường Đại học Bách khoa, ĐHQG-HCM");
    const note = filter.getByText("Bạn có hoàn cảnh khó khăn vẫn nộp được các học bổng không yêu cầu điều kiện này.");
    assert.equal(await note.isVisible(), false);
    await press("Yêu cầu hoàn cảnh khó khăn", "Có");
    assert.deepEqual(await left(), [[GIAC_NGO], "Đã hết hạn 0"]);
    assert.equal(await note.isVisible(), true, "the scholarships without the condition are for a reader in hardship too");
    // The address of a scholarship they hide clears them all, the menu too.
    await page.evaluate((id) => (location.hash = id), await listRow(page, VPBANKER).getAttribute("id"));
    await page.locator(`${LIST} li:target details[open]`).waitFor();
    assert.equal(await school.inputValue(), "");
    assert.equal(await note.isVisible(), false);
    assert.deepEqual(await filter.locator("[aria-pressed=true]").allTextContents().then((all) => all.map((t) => t.trim())), ["Tất cả", "Tất cả", "Tất cả"]);
    assert.deepEqual(await left(), [[DONG_HANH, GIAC_NGO, VPBANKER], "Đã hết hạn 11"]);
    await page.context().close();
  });

  test("a filter no open scholarship passes leaves a line in the calendar, whose button shows them all again", { skip }, async () => {
    const page = await openAt("2026-12-12T09:00:00+07:00");
    await page.getByRole("button", { name: "Sau đại học", exact: true }).click();
    const calendar = page.locator("[data-section=scholarship-calendar]");
    assert.deepEqual(await onCalendar(page), []);
    assert.equal(await calendar.getByText("Không có học bổng nào đang nhận hồ sơ khớp với bộ lọc.").isVisible(), true);
    assert.equal(await calendar.locator("[data-scroller]").isVisible(), false, "no empty chart");
    await calendar.getByRole("button", { name: "Xóa bộ lọc" }).click();
    assert.deepEqual(await onCalendar(page), [VPBANKER]);
    await page.context().close();
  });

  test("the button that clears the filters hands the keyboard on: to the first filter from the calendar, to its group's tab from the list", { skip }, async () => {
    const page = await openAt("2026-12-12T09:00:00+07:00");
    /** What the keyboard is on, and whether it is in view. */
    const focused = () => page.evaluate(() => [document.activeElement.textContent.replace(/\s+/g, " ").trim(), document.activeElement.checkVisibility()]);
    for (const [from, to] of [
      ["[data-section=scholarship-calendar]", "Tất cả"],
      ["[data-panel=open]", "Đang nhận hồ sơ 1"],
    ]) {
      await page.getByRole("button", { name: "Sau đại học", exact: true }).click();
      await page.locator(from).getByRole("button", { name: "Xóa bộ lọc" }).press("Enter");
      assert.deepEqual(await focused(), [to, true], from);
    }
    await page.context().close();
  });

  test("the list says what it is filtered by, beside its tabs, and its button there clears the filters", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const line = page.locator(`${LIST} [data-chosen]`);
    assert.equal(await line.isVisible(), false, "nothing chosen");
    await page.getByRole("button", { name: "Việt Nam", exact: true }).click();
    await page.getByRole("combobox", { name: "Trường đang học" }).selectOption("Trường khác");
    await page.getByRole("button", { name: "Không", exact: true }).click();
    assert.equal(
      await line.locator("[data-chosen-words]").textContent(),
      "Đang lọc theo nơi học: Việt Nam; trường đang học: Trường khác; yêu cầu hoàn cảnh khó khăn: Không.",
    );
    await line.getByRole("button", { name: "Xóa bộ lọc" }).press("Enter");
    assert.equal(await line.isVisible(), false);
    assert.deepEqual((await listed(page)).tabs, ["Đang nhận hồ sơ 3", "Đã hết hạn 11"]);
    assert.equal(await page.evaluate(() => document.activeElement.id), "tab-open", "the keyboard goes on from the chosen tab");
    await page.context().close();
  });

  test("on a phone the filters fold under one button that counts what is chosen; wider, they all show", { skip }, async () => {
    const wide = await openAt("2026-12-01T09:00:00+07:00", { width: 768 });
    assert.equal(await wide.locator("[data-filter-fold]").isVisible(), false);
    assert.equal(await wide.getByRole("button", { name: "Đại học", exact: true }).isVisible(), true);
    await wide.context().close();

    const page = await openAt("2026-12-01T09:00:00+07:00", { width: 390 });
    const fold = page.locator("[data-section=scholarship-filter]").getByRole("button", { name: /^\s*Bộ lọc/ });
    const level = page.getByRole("button", { name: "Đại học", exact: true });
    const text = () => fold.textContent().then((t) => t.replace(/\s+/g, " ").trim());
    assert.deepEqual([await fold.getAttribute("aria-expanded"), await level.isVisible(), await text()], ["false", false, "Bộ lọc"]);
    const folded = await page.locator("[data-section=scholarship-filter]").evaluate((s) => s.getBoundingClientRect().height);
    assert.ok(folded < 100, `folded, the filters take ${folded} px`);
    await fold.click();
    await level.click();
    await page.getByRole("button", { name: "Có", exact: true }).click();
    assert.deepEqual([await fold.getAttribute("aria-expanded"), await level.isVisible(), await text()], ["true", true, "Bộ lọc 2 đang chọn"]);
    await fold.click();
    assert.deepEqual([await level.isVisible(), await text()], [false, "Bộ lọc 2 đang chọn"], "folded again, the choice holds");
    assert.deepEqual((await listed(page)).tabs, ["Đang nhận hồ sơ 2", "Đã hết hạn 1"]);
    // No open scholarship is left: the calendar's button clears the filters and hands the keyboard to the only filter control in view.
    await fold.click();
    await page.getByRole("button", { name: "Nước ngoài, ngắn hạn", exact: true }).click();
    await fold.click();
    await page.locator("[data-section=scholarship-calendar]").getByRole("button", { name: "Xóa bộ lọc" }).press("Enter");
    assert.equal(await text(), "Bộ lọc");
    assert.equal(await fold.evaluate((b) => b === document.activeElement), true);
    await page.context().close();
  });

  test("the calendar comes back at the week the reader chose once a filter that emptied it is cleared", { skip }, async () => {
    const page = await openAt("2026-12-12T09:00:00+07:00");
    /** The first day in view, once the rows have followed the head. */
    const at = () =>
      page.evaluate(async () => {
        for (let i = 0; i < 3; i++) await new Promise((ok) => requestAnimationFrame(ok));
        return document.querySelector("[data-scroller]").scrollLeft / document.querySelector("[data-day]").getBoundingClientRect().width;
      });
    await page.getByRole("button", { name: "Xem tuần sau" }).click();
    assert.equal(await at(), 14);
    await page.getByRole("button", { name: "Sau đại học", exact: true }).click();
    await page.locator("[data-section=scholarship-calendar]").getByRole("button", { name: "Xóa bộ lọc" }).click();
    assert.equal(await at(), 14);
    await page.context().close();
  });

  test("a title stays in view when no scholarship left in the calendar has a bar", { skip }, async () => {
    for (const width of [390, 900, 1440]) {
      const page = await openAt("2026-12-12T09:00:00+07:00", { width });
      assert.deepEqual(await onCalendar(page), [VPBANKER]);
      assert.ok(await page.locator("[data-scroller]").evaluate((s) => s.scrollLeft > 0), `${width} px: the days stand at the week of today`);
      const left = await page.locator(".row .text").evaluate((el) => el.getBoundingClientRect().left);
      assert.ok(left >= 0 && left < width / 2, `${width} px: ${left}`);
      await page.context().close();
    }
  });

  test("the days scroll sideways inside the calendar, a week at a time by its arrows", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00");
    const scroller = page.locator("[data-scroller]");
    const at = () => scroller.evaluate((s) => s.scrollLeft);
    const day = await page.locator("[data-day]").first().evaluate((d) => d.getBoundingClientRect().width);
    const [previous, next] = [page.getByRole("button", { name: "Xem tuần trước" }), page.getByRole("button", { name: "Xem tuần sau" })];
    const today = page.getByRole("button", { name: "Hôm nay" });
    assert.equal(day, Math.round(day), "a day is a whole number of pixels wide");
    assert.deepEqual([await at(), await previous.getAttribute("aria-disabled"), await today.isVisible()], [0, "true", false]);
    await next.click();
    await page.waitForFunction(([s, left]) => document.querySelector(s).scrollLeft === left, ["[data-scroller]", 7 * day]);
    await today.waitFor();
    assert.equal(await previous.getAttribute("aria-disabled"), "false");
    // The titles and the deadlines stay in view.
    for (const fixed of [".row .name", ".row .due"]) assert.equal(await page.locator(fixed).first().isVisible(), true, fixed);
    await today.click();
    await page.waitForFunction((s) => document.querySelector(s).scrollLeft === 0, "[data-scroller]");
    await page.context().close();
  });

  test("an arrow pressed again while the days still move goes a week on from where they were going", { skip }, async () => {
    const page = await openAt("2026-12-01T09:00:00+07:00", { motion: "no-preference" });
    const scroller = page.locator("[data-scroller]");
    const day = await page.locator("[data-day]").first().evaluate((d) => d.getBoundingClientRect().width);
    const arrivesAt = (days) => page.waitForFunction(([s, left]) => Math.abs(document.querySelector(s).scrollLeft - left) < 1, ["[data-scroller]", days * day]);
    /** Presses an arrow `times` times, each before the days have got there. */
    const press = (name, times) =>
      page.getByRole("button", { name }).evaluate(async (arrow, times) => {
        for (let i = 0; i < times; i++) {
          arrow.click();
          await new Promise((ok) => setTimeout(ok, 120));
        }
      }, times);
    await press("Xem tuần sau", 2);
    await arrivesAt(14);
    await press("Xem tuần trước", 2);
    await arrivesAt(0);
    // Moved by hand in between, they go on from there.
    await press("Xem tuần sau", 1);
    await arrivesAt(7);
    await scroller.evaluate((s, left) => s.scrollTo({ left, behavior: "instant" }), 3 * day);
    await page.waitForTimeout(400);
    await press("Xem tuần sau", 1);
    await arrivesAt(10);
    await page.context().close();
  });

  test("the keyboard reaches the calendar's arrows, \"Hôm nay\" and rows without moving the days", { skip }, async () => {
    for (const width of [390, 1000, 1440]) {
      const page = await openAt("2026-12-01T09:00:00+07:00", { width });
      /** The first day in view, once the rows have followed the head. */
      const at = () =>
        page.evaluate(async () => {
          for (let i = 0; i < 3; i++) await new Promise((ok) => requestAnimationFrame(ok));
          return document.querySelector("[data-scroller]").scrollLeft / document.querySelector("[data-day]").getBoundingClientRect().width;
        });
      const focused = () => page.evaluate(() => document.activeElement.ariaLabel ?? document.activeElement.textContent.replace(/\s+/g, " ").trim());
      // By the mouse, as the keyboard's own way to the arrow is what is tested.
      const next = page.getByRole("button", { name: "Xem tuần sau" });
      await next.scrollIntoViewIfNeeded();
      const { x, y } = await next.boundingBox();
      for (let i = 0; i < 2; i++) await page.mouse.click(x + 5, y + 5);
      assert.equal(await at(), 14, `${width} px: two weeks on`);
      await page.keyboard.press("Shift+Tab");
      assert.deepEqual([await focused(), await at()], ["Xem tuần trước", 14], `${width} px`);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.deepEqual([await focused(), await at()], ["Hôm nay", 14], `${width} px`);
      // The box of the days, then the first row.
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.match(await focused(), new RegExp(DONG_HANH), `${width} px`);
      assert.equal(await at(), 14, `${width} px: a row`);
      await page.keyboard.press("Tab");
      assert.deepEqual([await focused(), await at()], [ADD + DONG_HANH, 14], `${width} px: its link to Google Calendar`);
      await page.context().close();
    }
  });

  /** The fixture's few rows repeated below themselves: a calendar taller than the window. */
  const lengthen = (page) =>
    page.evaluate(() => {
      const list = document.querySelector("[data-section=scholarship-calendar] .rows");
      const rows = [...list.children];
      for (let i = 0; i < 9; i++) list.append(...rows.map((r) => r.cloneNode(true)));
    });

  test("the days stay under the nav while the rows scroll by, and leave with the last row", { skip }, async () => {
    for (const width of [390, 1000, 1440]) {
      const page = await openAt("2026-12-01T09:00:00+07:00", { width });
      await lengthen(page);
      /** Scrolls row `i` to `y`, and gives the edges of the nav, the days, that row and the calendar. */
      const at = (i, y) =>
        page.evaluate(
          ([i, y]) => {
            const box = (el) => el.getBoundingClientRect();
            const row = [...document.querySelectorAll(".row")].at(i);
            scrollBy({ top: box(row).top - y, behavior: "instant" });
            const days = box(document.querySelector(".days"));
            return {
              nav: box(document.querySelector("header")).bottom,
              days: [days.top, days.bottom],
              row: box(row).bottom,
              on: document.elementFromPoint(innerWidth / 2, days.top + days.height / 2)?.closest(".days") !== null,
            };
          },
          [i, y],
        );
      const middle = await at(12, 300);
      assert.ok(middle.days[0] >= middle.nav && middle.days[1] < 300, `${width} px: the days are between the nav and the row`);
      assert.equal(middle.on, true, `${width} px: the days lie over the rows`);
      const last = await at(-1, -100);
      assert.ok(last.days[1] <= Math.max(last.row, 0) + 2, `${width} px: the days go with the last row`);
      await page.context().close();
    }
    // Too low a window for a head that stays.
    const low = await openAt("2026-12-01T09:00:00+07:00", { width: 844 });
    await low.setViewportSize({ width: 844, height: 390 });
    await lengthen(low);
    assert.ok((await low.evaluate(() => {
      document.querySelectorAll(".row")[12].scrollIntoView({ behavior: "instant" });
      return document.querySelector(".days").getBoundingClientRect().bottom;
    })) < 0);
    await low.context().close();
  });

  test("the days and the rows scroll sideways together, whichever is scrolled", { skip }, async () => {
    for (const width of [390, 1000, 1440]) {
      const page = await openAt("2026-12-01T09:00:00+07:00", { width });
      await page.locator("[data-scroller]").evaluate((s) => s.scrollIntoView({ block: "center", behavior: "instant" }));
      const day = await page.locator("[data-day]").first().evaluate((d) => d.getBoundingClientRect().width);
      for (const [over, days] of [[".days", 3], [".track", 5], [".days", 8]]) {
        const { x, y } = await page.locator(over).first().evaluate((el) => {
          const box = el.getBoundingClientRect();
          return { x: innerWidth / 2, y: box.top + box.height / 2 };
        });
        await page.mouse.move(x, y);
        const from = await page.locator("[data-scroller]").evaluate((s) => s.scrollLeft);
        await page.mouse.wheel(days * day - from, 0);
        await page.waitForFunction(
          (left) => ["[data-scroller]", "[data-pinned]"].every((s) => Math.abs(document.querySelector(s).scrollLeft - left) < 1),
          days * day,
        );
      }
      const range = (s) => page.locator(s).evaluate((el) => el.scrollWidth - el.clientWidth);
      assert.equal(await range("[data-pinned]"), await range("[data-scroller]"), `${width} px: both end on the same day`);
      await page.context().close();
    }
  });

  test("the titles and the deadlines stay where they are up to the calendar's last day", { skip }, async () => {
    for (const width of [390, 1000, 1440]) {
      const page = await openAt("2026-12-01T09:00:00+07:00", { width });
      const places = () =>
        page.evaluate(() => [...document.querySelectorAll(".name, .due, .add, .corner")].map((el) => Math.round(el.getBoundingClientRect().left)));
      const before = await places();
      await page.locator("[data-scroller]").evaluate((s) => s.scrollTo({ left: s.scrollWidth, behavior: "instant" }));
      assert.deepEqual(await places(), before, `${width} px`);
      // Firefox keeps a title in view only as far as its row's own box reaches.
      const short = await page.evaluate(() =>
        [...document.querySelectorAll(".row")].filter((r) => r.scrollWidth > r.clientWidth + 1 || [...r.children].some((c) => getComputedStyle(c).flexBasis !== "auto")).length,
      );
      assert.equal(short, 0, `${width} px: a row is as wide as its columns, whose sizes are widths`);
      await page.context().close();
    }
  });

  test("a white strip lies over each side of the days and the rows, where days under a fixed column could show", { skip }, async () => {
    // An odd width: the calendar's sides fall between two pixels.
    const page = await openAt("2026-12-01T09:00:00+07:00", { width: 1535 });
    const { strips, boxes } = await page.evaluate(() => {
      const rects = (s) => [...document.querySelectorAll(s)].map((el) => el.getBoundingClientRect().toJSON());
      return { strips: rects(".edge"), boxes: rects("[data-pinned], [data-scroller]") };
    });
    assert.deepEqual([strips.length, boxes.length], [2, 2]);
    for (const box of boxes) {
      for (const [i, side] of [box.left, box.right].entries()) {
        assert.ok(strips[i].left <= side - 1 && strips[i].right >= side + 1, "from outside the side to inside it");
        assert.ok(strips[i].bottom >= box.bottom, "all the way down");
      }
    }
    await page.context().close();
  });

  test("the page itself never scrolls sideways, and who may apply shows once its row is unfolded", { skip }, async () => {
    for (const width of [390, 768, 1000, 1440]) {
      const page = await openAt("2026-12-01T09:00:00+07:00", { width });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${width} px`);
      assert.equal(await page.locator("[data-scroller]").evaluate((s) => s.scrollWidth > s.clientWidth), true, `${width} px: the days scroll`);
      const row = listRow(page, DONG_HANH);
      const eligibility = row.getByText("Sinh viên năm thứ nhất và năm thứ hai");
      assert.equal(await eligibility.isVisible(), false);
      await row.locator("summary").click();
      assert.equal(await eligibility.isVisible(), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${width} px, a row unfolded`);
      await page.context().close();
    }
  });
});
